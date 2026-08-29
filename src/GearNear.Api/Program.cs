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
using Hangfire;
using Hangfire.PostgreSql;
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

// CORS
builder.Services.AddCors(opts =>
    opts.AddDefaultPolicy(p =>
        p.WithOrigins("http://localhost:3000")
         .AllowAnyHeader()
         .AllowAnyMethod()));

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
app.MapHangfireDashboard("/hangfire");

app.Run();
