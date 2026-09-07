# Build from the repo root: docker build -f src/GearNear.Api/Dockerfile .
FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src

# Restore against the project files alone so the layer survives source edits.
COPY src/GearNear.sln ./
COPY src/GearNear.Api/GearNear.Api.csproj                   src/GearNear.Api/
COPY src/GearNear.Shared/GearNear.Shared.csproj             src/GearNear.Shared/
COPY src/GearNear.Identity/GearNear.Identity.csproj         src/GearNear.Identity/
COPY src/GearNear.Catalog/GearNear.Catalog.csproj           src/GearNear.Catalog/
COPY src/GearNear.Booking/GearNear.Booking.csproj           src/GearNear.Booking/
COPY src/GearNear.Payments/GearNear.Payments.csproj         src/GearNear.Payments/
COPY src/GearNear.Logistics/GearNear.Logistics.csproj       src/GearNear.Logistics/
COPY src/GearNear.Notifications/GearNear.Notifications.csproj src/GearNear.Notifications/
COPY src/GearNear.Reviews/GearNear.Reviews.csproj           src/GearNear.Reviews/
COPY src/GearNear.Admin/GearNear.Admin.csproj               src/GearNear.Admin/
RUN dotnet restore src/GearNear.Api/GearNear.Api.csproj

COPY src/ src/
RUN dotnet publish src/GearNear.Api/GearNear.Api.csproj -c Release -o /app --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS runtime
WORKDIR /app

# curl is for the healthcheck; the aspnet image ships without an HTTP client.
RUN apt-get update \
 && apt-get install -y --no-install-recommends curl \
 && rm -rf /var/lib/apt/lists/* \
 && adduser --system --group --uid 1001 gearnear \
 && mkdir -p /var/lib/gearnear/uploads \
 && chown -R gearnear:gearnear /var/lib/gearnear

COPY --from=build --chown=gearnear:gearnear /app ./
USER gearnear

EXPOSE 8080
ENV ASPNETCORE_URLS=http://+:8080 \
    ASPNETCORE_ENVIRONMENT=Production

# Liveness only. Readiness (/health/ready) also proves the database and is for the
# orchestrator to poll — a container should not kill itself because the DB blipped.
HEALTHCHECK --interval=30s --timeout=3s --start-period=20s --retries=3 \
    CMD curl -fsS http://localhost:8080/health || exit 1

ENTRYPOINT ["dotnet", "GearNear.Api.dll"]
