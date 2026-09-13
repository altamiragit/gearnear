using GearNear.Booking.Application.Events;
using GearNear.Booking.Contracts;
using GearNear.Booking.Domain;
using BookingEntity = GearNear.Booking.Domain.Booking;
using GearNear.Catalog.Infrastructure;
using GearNear.Shared.Common;
using GearNear.Shared.Events;
using Microsoft.EntityFrameworkCore;

namespace GearNear.Booking.Infrastructure;

public sealed class BookingService : IBookingService
{
    private readonly BookingDbContext _db;
    private readonly CatalogDbContext _catalog;
    private readonly IEventBus _eventBus;

    public BookingService(BookingDbContext db, CatalogDbContext catalog, IEventBus eventBus)
    {
        _db = db;
        _catalog = catalog;
        _eventBus = eventBus;
    }

    public async Task<BookingDraft> CreateDraftAsync(CreateBookingRequest request, CancellationToken ct)
    {
        if (request.Items.Count == 0)
            throw new ArgumentException("At least one item is required.");

        var rentalDays = request.RentalEnd.DayNumber - request.RentalStart.DayNumber;
        if (rentalDays <= 0)
            throw new ArgumentException("RentalEnd must be after RentalStart.");

        // Load all requested items
        var itemIds = request.Items.Select(i => i.ItemId).ToList();
        var catalogItems = await _catalog.Items
            .AsNoTracking()
            .Where(i => itemIds.Contains(i.Id) && i.IsActive)
            .ToListAsync(ct);

        if (catalogItems.Count != itemIds.Count)
            throw new InvalidOperationException("One or more items are not available.");

        // Check availability for all items
        foreach (var catalogItem in catalogItems)
        {
            var overlapping = await _db.Bookings
                .AnyAsync(b =>
                    b.Items.Any(bi => bi.ItemId == catalogItem.Id) &&
                    b.Status != "cancelled" &&
                    b.RentalStart < request.RentalEnd &&
                    b.RentalEnd > request.RentalStart, ct);

            if (overlapping)
                throw new InvalidOperationException($"Item '{catalogItem.Title}' is not available for the requested dates.");
        }

        var feeConfig = await _db.PlatformFeeConfigs
            .OrderByDescending(f => f.EffectiveFrom)
            .FirstOrDefaultAsync(ct);

        var feePercent = feeConfig?.FeePercentage ?? 0.10m;

        decimal subtotal = 0;
        decimal depositTotal = 0;
        var bookingItemDetails = new List<BookingItemDetail>();

        var holdExpiresAt = DateTime.UtcNow.AddMinutes(30);

        var booking = new BookingEntity
        {
            Id = Guid.NewGuid(),
            BookingRef = GenerateBookingRef(),
            RenterId = request.RenterId,
            SupplierId = request.SupplierId,
            CityId = request.CityId,
            Status = "draft",
            RentalStart = request.RentalStart,
            RentalEnd = request.RentalEnd,
            DeliveryHotelName = request.DeliveryHotelName,
            DeliveryAddress = request.DeliveryAddress,
            HoldExpiresAt = holdExpiresAt,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        foreach (var reqItem in request.Items)
        {
            var catalogItem = catalogItems.First(i => i.Id == reqItem.ItemId);
            var qty = reqItem.Quantity > 0 ? reqItem.Quantity : 1;
            var lineSubtotal = catalogItem.DailyRate * rentalDays * qty;
            var lineDeposit = catalogItem.DepositAmount * qty;

            subtotal += lineSubtotal;
            depositTotal += lineDeposit;

            booking.Items.Add(new BookingItem
            {
                Id = Guid.NewGuid(),
                BookingId = booking.Id,
                ItemId = catalogItem.Id,
                ItemTitleSnapshot = catalogItem.Title,
                UnitDailyRate = catalogItem.DailyRate,
                RentalDays = rentalDays,
                Quantity = (short)qty,
                Subtotal = lineSubtotal,
                CreatedAt = DateTime.UtcNow
            });

            bookingItemDetails.Add(new BookingItemDetail(
                catalogItem.Id,
                catalogItem.Title,
                catalogItem.DailyRate,
                catalogItem.DepositAmount,
                qty,
                lineSubtotal));
        }

        var platformFee = Math.Round(subtotal * feePercent, 2);
        var totalAmount = subtotal + depositTotal + platformFee;

        booking.Subtotal = subtotal;
        booking.DepositTotal = depositTotal;
        booking.PlatformFee = platformFee;
        booking.TotalAmount = totalAmount;

        booking.StatusHistory.Add(new BookingStatusHistory
        {
            Id = Guid.NewGuid(),
            BookingId = booking.Id,
            FromStatus = null,
            ToStatus = "draft",
            ChangedBy = request.RenterId,
            Note = "Booking draft created",
            CreatedAt = DateTime.UtcNow
        });

        _db.Bookings.Add(booking);
        await _db.SaveChangesAsync(ct);

        await _eventBus.PublishAsync(new BookingDraftCreatedEvent(booking.Id, booking.RenterId, holdExpiresAt), ct);

        return new BookingDraft(
            booking.Id,
            booking.BookingRef,
            booking.Status,
            booking.RentalStart,
            booking.RentalEnd,
            booking.Subtotal,
            booking.DepositTotal,
            booking.PlatformFee,
            booking.TotalAmount,
            holdExpiresAt,
            bookingItemDetails);
    }

    public async Task<BookingDetail> ConfirmBookingAsync(Guid bookingId, CancellationToken ct)
    {
        var booking = await _db.Bookings
            .Include(b => b.Items)
            .Include(b => b.StatusHistory)
            .FirstOrDefaultAsync(b => b.Id == bookingId, ct)
            ?? throw new InvalidOperationException($"Booking {bookingId} not found.");

        if (booking.Status != "draft")
            throw new InvalidOperationException($"Booking {bookingId} is not in draft status.");

        if (booking.HoldExpiresAt.HasValue && booking.HoldExpiresAt.Value < DateTime.UtcNow)
            throw new InvalidOperationException($"Booking {bookingId} hold has expired.");

        var previousStatus = booking.Status;
        booking.Status = "confirmed";
        booking.UpdatedAt = DateTime.UtcNow;

        // Added via the DbSet, not the navigation collection: the parent is already
        // tracked as Unchanged, so EF would use its key-set heuristic on an entity
        // reached through a navigation and — seeing a populated Guid on a
        // ValueGeneratedOnAdd key — mark it Modified, issuing an UPDATE that matches
        // no row. The draft path gets away with it only because its parent is Added.
        _db.BookingStatusHistories.Add(new BookingStatusHistory
        {
            Id = Guid.NewGuid(),
            BookingId = booking.Id,
            FromStatus = previousStatus,
            ToStatus = "confirmed",
            ChangedBy = booking.RenterId,
            Note = "Booking confirmed by renter",
            CreatedAt = DateTime.UtcNow
        });

        await _db.SaveChangesAsync(ct);

        await _eventBus.PublishAsync(new BookingConfirmedEvent(
            booking.Id,
            booking.RenterId,
            booking.SupplierId,
            booking.CityId,
            booking.RentalStart,
            booking.RentalEnd), ct);

        return new BookingDetail(
            booking.Id,
            booking.BookingRef,
            booking.RenterId,
            booking.Status,
            booking.RentalStart,
            booking.RentalEnd,
            booking.TotalAmount,
            booking.CreatedAt);
    }

    public async Task CancelBookingAsync(Guid bookingId, Guid cancelledBy, string reason, CancellationToken ct)
    {
        var booking = await _db.Bookings
            .Include(b => b.StatusHistory)
            .FirstOrDefaultAsync(b => b.Id == bookingId, ct)
            ?? throw new InvalidOperationException($"Booking {bookingId} not found.");

        if (booking.Status == "cancelled")
            throw new InvalidOperationException($"Booking {bookingId} is already cancelled.");

        var previousStatus = booking.Status;
        booking.Status = "cancelled";
        booking.CancelledAt = DateTime.UtcNow;
        booking.CancellationReason = reason;
        booking.UpdatedAt = DateTime.UtcNow;

        // Via the DbSet for the same reason as ConfirmBookingAsync above.
        _db.BookingStatusHistories.Add(new BookingStatusHistory
        {
            Id = Guid.NewGuid(),
            BookingId = booking.Id,
            FromStatus = previousStatus,
            ToStatus = "cancelled",
            ChangedBy = cancelledBy,
            Note = reason,
            CreatedAt = DateTime.UtcNow
        });

        await _db.SaveChangesAsync(ct);

        await _eventBus.PublishAsync(new BookingCancelledEvent(booking.Id, booking.RenterId, reason), ct);
    }

    public async Task<BookingDetail?> GetBookingAsync(Guid bookingId, CancellationToken ct)
    {
        var booking = await _db.Bookings
            .AsNoTracking()
            .Include(b => b.Items)
            .FirstOrDefaultAsync(b => b.Id == bookingId, ct);

        if (booking is null) return null;

        return new BookingDetail(
            booking.Id,
            booking.BookingRef,
            booking.RenterId,
            booking.Status,
            booking.RentalStart,
            booking.RentalEnd,
            booking.TotalAmount,
            booking.CreatedAt);
    }

    public async Task<PagedResult<BookingSummary>> GetRenterBookingsAsync(
        Guid renterId, int page, int pageSize, CancellationToken ct)
    {
        var query = _db.Bookings
            .AsNoTracking()
            .Include(b => b.Items)
            .Where(b => b.RenterId == renterId)
            .OrderByDescending(b => b.CreatedAt);

        var totalCount = await query.CountAsync(ct);

        var bookings = await query
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(ct);

        var summaries = bookings.Select(b =>
        {
            var firstName = b.Items.FirstOrDefault();
            return new BookingSummary(
                b.Id,
                b.BookingRef,
                firstName?.ItemTitleSnapshot ?? "",
                b.Items.Count,
                b.RentalStart,
                b.RentalEnd,
                b.TotalAmount,
                b.Status,
                b.CreatedAt);
        }).ToList();

        return new PagedResult<BookingSummary>(summaries, totalCount, page, pageSize);
    }

    private static string GenerateBookingRef()
    {
        var timestamp = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
        var suffix = Guid.NewGuid().ToString("N")[..6].ToUpperInvariant();
        return $"GN{timestamp}{suffix}";
    }
}
