namespace GearNear.Admin.Contracts;

public record PlatformStatsDto(
    int TotalUsers,
    int TotalSuppliers,
    int TotalItems,
    int ActiveBookings,
    int OpenDisputes,
    decimal TotalRevenue);

public record AdminUserDto(
    Guid Id,
    string Email,
    string FullName,
    string Role,
    bool IsActive,
    DateTime CreatedAt,
    int BookingCount);

public record AdminDisputeDto(
    Guid Id,
    Guid BookingId,
    string BookingRef,
    string OpenedByName,
    string Reason,
    string Status,
    string? ResolutionNote,
    DateTime CreatedAt,
    DateTime UpdatedAt);

public record ResolveDisputeDto(string Status, string ResolutionNote);

public record FeatureFlagDto(string Key, bool IsEnabled, string? Description, DateTime UpdatedAt);

public record ToggleFlagDto(bool IsEnabled);

public record AuditLogDto(
    Guid Id,
    string? ActorName,
    string Action,
    string EntityType,
    // Flags are identified by key, disputes and users by id. Exactly one is set.
    string? EntityKey,
    Guid? EntityId,
    DateTime CreatedAt);
