using GearNear.Reviews.Contracts;
using GearNear.Reviews.Infrastructure;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace GearNear.Reviews;

public static class ReviewsModule
{
    public static IServiceCollection AddReviewsModule(this IServiceCollection services, IConfiguration config)
    {
        services.AddDbContext<ReviewsDbContext>(opts =>
            opts.UseNpgsql(config.GetConnectionString("Default"))
                .UseSnakeCaseNamingConvention());
        services.AddScoped<IReviewsService, ReviewsService>();
        return services;
    }
}
