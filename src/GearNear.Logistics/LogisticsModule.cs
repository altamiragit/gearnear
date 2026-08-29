using GearNear.Logistics.Contracts;
using GearNear.Logistics.Infrastructure;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace GearNear.Logistics;

public static class LogisticsModule
{
    public static IServiceCollection AddLogisticsModule(this IServiceCollection services, IConfiguration config)
    {
        services.AddDbContext<LogisticsDbContext>(opts =>
            opts.UseNpgsql(config.GetConnectionString("Default"))
                .UseSnakeCaseNamingConvention());
        services.AddScoped<ILogisticsService, LogisticsService>();
        return services;
    }
}
