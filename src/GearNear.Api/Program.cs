using GearNear.Admin;
using GearNear.Booking;
using GearNear.Catalog;
using GearNear.Identity;
using GearNear.Logistics;
using GearNear.Notifications;
using GearNear.Payments;
using GearNear.Reviews;
using GearNear.Shared.Events;
using GearNear.Shared.Storage;
using GearNear.Api.Infrastructure;
using Hangfire;
using Hangfire.Dashboard;
using Hangfire.PostgreSql;
using Microsoft.AspNetCore.Diagnostics.HealthChecks;
using Microsoft.Extensions.FileProviders;
using Microsoft.OpenApi.Models;
using Serilog;

var builder = WebApplication.CreateBuilder(args);

// Serilog
builder.Host.UseSerilog((ctx, lc) =>
{
    lc.ReadFrom.Configuration(ctx.Configuration)
      .WriteTo.Console();
});

// Modules
builder.Services.AddIdentityModule(builder.Configuration);
builder.Services.AddCatalogModule(builder.Configuration);
builder.Services.AddBookingModule(builder.Configuration);
builder.Services.AddPaymentsModule(builder.Configuration);
builder.Services.AddLogisticsModule(builder.Configuration);
builder.Services.AddNotificationsModule(builder.Configuration);
builder.Services.AddReviewsModule(builder.Configuration);
builder.Services.AddAdminModule(builder.Configuration);

// Shared infrastructure
builder.Services.AddScoped<IEventBus, MediatREventBus>();
builder.Services.AddSingleton<IFileStorage, LocalFileStorage>();

// MediatR — scan all module assemblies
builder.Services.AddMediatR(cfg =>
{
    cfg.RegisterServicesFromAssemblies(
        typeof(GearNear.Identity.IdentityModule).Assembly,
        typeof(GearNear.Catalog.CatalogModule).Assembly,
        typeof(GearNear.Booking.BookingModule).Assembly,
        typeof(GearNear.Payments.PaymentsModule).Assembly,
        typeof(GearNear.Logistics.LogisticsModule).Assembly,
        typeof(GearNear.Notifications.NotificationsModule).Assembly,
        typeof(GearNear.Reviews.ReviewsModule).Assembly,
        typeof(GearNear.Admin.AdminModule).Assembly
    );
});

// Hangfire
builder.Services.AddHangfire(cfg =>
    cfg.UsePostgreSqlStorage(c =>
        c.UseNpgsqlConnection(builder.Configuration.GetConnectionString("Default"))));
builder.Services.AddHangfireServer();

// Controllers + Swagger
builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new OpenApiInfo { Title = "GearNear API", Version = "v1" });
    c.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Description = "JWT Authorization header. Enter: Bearer {token}",
        Name = "Authorization",
        In = ParameterLocation.Header,
        Type = SecuritySchemeType.ApiKey,
        Scheme = "Bearer"
    });
    c.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        {
            new OpenApiSecurityScheme
            {
                Reference = new OpenApiReference { Type = ReferenceType.SecurityScheme, Id = "Bearer" }
            },
            Array.Empty<string>()
        }
    });
});

// CORS — origins come from Cors:AllowedOrigins so a deployed frontend can be
// allowed without a rebuild. Falls back to the local dev frontend.
var allowedOrigins = builder.Configuration
    .GetSection("Cors:AllowedOrigins").Get<string[]>() ?? ["http://localhost:3000"];

builder.Services.AddCors(opts =>
    opts.AddDefaultPolicy(p =>
        p.WithOrigins(allowedOrigins)
         .AllowAnyHeader()
         .AllowAnyMethod()));

// Health checks: /health is liveness, /health/ready also proves the database.
builder.Services.AddHealthChecks()
    .AddCheck<DatabaseHealthCheck>("database", tags: ["ready"]);

// Authorization
builder.Services.AddAuthorization();

var app = builder.Build();

app.UseSerilogRequestLogging();
app.UseCors();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

// Serve what LocalFileStorage writes. Without this, uploaded photos are stored but
// every URL GetPublicUrl hands out 404s. The request path is derived from
// FileStorage:BaseUrl so the advertised URL and the route cannot drift apart.
var uploadsBasePath = app.Configuration["FileStorage:BasePath"]!;
Directory.CreateDirectory(uploadsBasePath);
app.UseStaticFiles(new StaticFileOptions
{
    FileProvider = new PhysicalFileProvider(uploadsBasePath),
    RequestPath = new Uri(app.Configuration["FileStorage:BaseUrl"]!).AbsolutePath.TrimEnd('/')
});

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

app.MapHealthChecks("/health", new HealthCheckOptions { Predicate = _ => false });
app.MapHealthChecks("/health/ready", new HealthCheckOptions { Predicate = c => c.Tags.Contains("ready") });

// Hangfire's default filter allows local requests only, which behind a proxy means
// everyone. Gate the dashboard on the configured credentials instead.
app.MapHangfireDashboard("/hangfire", new DashboardOptions
{
    Authorization =
    [
        new HangfireDashboardAuthorization(
            app.Configuration["Hangfire:DashboardUser"] ?? "admin",
            app.Configuration["Hangfire:DashboardPassword"]
                ?? throw new InvalidOperationException("Hangfire:DashboardPassword is not configured."))
    ]
});

app.Run();
