using GearNear.Catalog.Contracts;
using GearNear.Catalog.Infrastructure;
using GearNear.Shared.Storage;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace GearNear.Catalog;

public static class CatalogModule
{
    public static IServiceCollection AddCatalogModule(this IServiceCollection services, IConfiguration config)
    {
        services.AddDbContext<CatalogDbContext>(opts =>
            opts.UseNpgsql(config.GetConnectionString("Default"))
                .UseSnakeCaseNamingConvention());

        services.AddScoped<ICatalogService, CatalogService>();
        services.AddScoped<ISupplierService, SupplierService>();
        services.AddSingleton<IFileStorage, LocalFileStorage>();

        return services;
    }
}
