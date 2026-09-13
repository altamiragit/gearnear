using GearNear.Shared.Common;

namespace GearNear.Admin.Contracts;

public interface IAdminService
{
    Task<PlatformStatsDto> GetStatsAsync(CancellationToken ct = default);
    Task<PagedResult<AdminUserDto>> GetUsersAsync(int page, int pageSize, string? role, string? search, CancellationToken ct = default);
    // adminId is who performed the action — every mutation here writes an audit entry.
    Task SetUserActiveAsync(Guid userId, Guid adminId, bool isActive, CancellationToken ct = default);
    Task<PagedResult<AdminDisputeDto>> GetDisputesAsync(int page, int pageSize, string? status, CancellationToken ct = default);

    /// <summary>Opens a dispute against a booking. Raised by a renter or supplier, not an admin.</summary>
    Task<Guid> CreateDisputeAsync(Guid bookingId, Guid openedBy, string reason, Guid? damageClaimId, CancellationToken ct = default);
    Task ResolveDisputeAsync(Guid disputeId, Guid adminId, ResolveDisputeDto dto, CancellationToken ct = default);
    Task<IReadOnlyList<FeatureFlagDto>> GetFeatureFlagsAsync(CancellationToken ct = default);
    Task ToggleFeatureFlagAsync(string key, Guid adminId, bool isEnabled, CancellationToken ct = default);
    Task UpsertFeatureFlagAsync(string key, Guid adminId, bool isEnabled, string? description, CancellationToken ct = default);
    Task<PagedResult<AuditLogDto>> GetAuditLogAsync(int page, int pageSize, CancellationToken ct = default);
}
