using GearNear.Payments.Contracts;
using GearNear.Payments.Infrastructure;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Stripe;

namespace GearNear.Payments;

public static class PaymentsModule
{
    public static IServiceCollection AddPaymentsModule(this IServiceCollection services, IConfiguration config)
    {
        services.AddDbContext<PaymentsDbContext>(opts =>
            opts.UseNpgsql(config.GetConnectionString("Default"))
                .UseSnakeCaseNamingConvention());

        // Stripe global API key
        StripeConfiguration.ApiKey = config["Stripe:SecretKey"];

        services.AddScoped<IPaymentsService, PaymentsService>();

        return services;
    }
}
