using GearNear.Notifications.Contracts;
using GearNear.Notifications.Infrastructure;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace GearNear.Notifications;

public static class NotificationsModule
{
    public static IServiceCollection AddNotificationsModule(this IServiceCollection services, IConfiguration config)
    {
        services.AddDbContext<NotificationsDbContext>(opts =>
            opts.UseNpgsql(config.GetConnectionString("Default"))
                .UseSnakeCaseNamingConvention());
        services.AddScoped<INotificationsService, NotificationsService>();
        services.AddScoped<INotificationSender, StubNotificationSender>();
        return services;
    }
}
