using GearNear.Reviews.Contracts;
using GearNear.Reviews.Domain;
using GearNear.Shared.Common;
using Microsoft.EntityFrameworkCore;

namespace GearNear.Reviews.Infrastructure;

public class ReviewsService(ReviewsDbContext db) : IReviewsService
{
    private static readonly HashSet<string> ValidRevieweeTypes = ["item", "supplier", "renter"];

    public async Task<ReviewDto> CreateReviewAsync(CreateReviewRequest request, CancellationToken ct = default)
    {
        if (!ValidRevieweeTypes.Contains(request.RevieweeType))
            throw new ArgumentException($"Invalid revieweeType '{request.RevieweeType}'. Must be one of: item, supplier, renter.");

        if (request.RatingOverall < 1 || request.RatingOverall > 5)
            throw new ArgumentException("RatingOverall must be between 1 and 5.");

        var duplicate = await db.Reviews.AnyAsync(
            r => r.BookingId == request.BookingId && r.ReviewerId == request.ReviewerId && r.RevieweeType == request.RevieweeType, ct);
        if (duplicate)
            throw new InvalidOperationException("Review already submitted");

        var review = new Review
        {
            Id = Guid.NewGuid(),
            BookingId = request.BookingId,
            ReviewerId = request.ReviewerId,
            RevieweeType = request.RevieweeType,
            RevieweeId = request.RevieweeId,
            RatingOverall = request.RatingOverall,
            RatingDescription = request.RatingDescription,
            RatingCondition = request.RatingCondition,
            RatingDelivery = request.RatingDelivery,
            RatingCommunication = request.RatingCommunication,
            Body = request.Body,
            IsVisible = true,
            CreatedAt = DateTime.UtcNow
        };

        db.Reviews.Add(review);
        await db.SaveChangesAsync(ct);
        return ToDto(review);
    }

    public async Task<ReviewDto> AddSupplierResponseAsync(AddSupplierResponseRequest request, CancellationToken ct = default)
    {
        var review = await db.Reviews.FindAsync([request.ReviewId], ct)
            ?? throw new KeyNotFoundException($"Review {request.ReviewId} not found.");

        if (review.SupplierResponse is not null)
            throw new InvalidOperationException("A supplier response has already been submitted for this review.");

        review.SupplierResponse = request.Response;
        review.SupplierRespondedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(ct);
        return ToDto(review);
    }

    public async Task<PagedResult<ReviewDto>> GetReviewsForEntityAsync(Guid revieweeId, string revieweeType, int page, int pageSize, CancellationToken ct = default)
    {
        var query = db.Reviews
            .Where(r => r.RevieweeId == revieweeId && r.RevieweeType == revieweeType && r.IsVisible);

        var total = await query.CountAsync(ct);
        var items = await query
            .OrderByDescending(r => r.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(ct);

        return new PagedResult<ReviewDto>(items.Select(ToDto).ToList(), total, page, pageSize);
    }

    public async Task<ReviewDto?> GetReviewAsync(Guid reviewId, CancellationToken ct = default)
    {
        var review = await db.Reviews.FindAsync([reviewId], ct);
        return review is null ? null : ToDto(review);
    }

    private static ReviewDto ToDto(Review r) => new(
        r.Id, r.BookingId, r.ReviewerId, r.RevieweeType, r.RevieweeId,
        r.RatingOverall, r.RatingDescription, r.RatingCondition, r.RatingDelivery, r.RatingCommunication,
        r.Body, r.SupplierResponse, r.SupplierRespondedAt, r.IsVisible, r.CreatedAt);
}
