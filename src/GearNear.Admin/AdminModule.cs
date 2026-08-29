using GearNear.Admin.Contracts;
using GearNear.Admin.Infrastructure;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace GearNear.Admin;

public static class AdminModule
{
    public static IServiceCollection AddAdminModule(this IServiceCollection services, IConfiguration config)
    {
        services.AddDbContext<AdminDbContext>(opts =>
            opts.UseNpgsql(config.GetConnectionString("Default"))
                .UseSnakeCaseNamingConvention());
        services.AddScoped<IAdminService, AdminService>();
        return services;
    }
}
