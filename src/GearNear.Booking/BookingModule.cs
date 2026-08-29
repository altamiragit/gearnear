using GearNear.Booking.Contracts;
using GearNear.Booking.Infrastructure;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace GearNear.Booking;

public static class BookingModule
{
    public static IServiceCollection AddBookingModule(this IServiceCollection services, IConfiguration config)
    {
        services.AddDbContext<BookingDbContext>(opts =>
            opts.UseNpgsql(config.GetConnectionString("Default"))
                .UseSnakeCaseNamingConvention());

        services.AddScoped<IBookingService, BookingService>();

        return services;
    }
}
