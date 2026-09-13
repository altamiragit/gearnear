namespace GearNear.Admin.Domain;

public class AuditLog
{
    public Guid Id { get; set; }
    public Guid? ActorId { get; set; }
    public string Action { get; set; } = "";
    public string EntityType { get; set; } = "";
    public Guid? EntityId { get; set; }
    public string? EntityKey { get; set; }
    public string? OldValue { get; set; }
    public string? NewValue { get; set; }
    /// <summary>
    /// IPAddress, not string: the column is inet and Npgsql maps inet to IPAddress.
    /// A string property makes EF send text, and Postgres rejects the whole insert with
    /// 42804 even when the value is null, because the column is still written.
    /// </summary>
    public System.Net.IPAddress? IpAddress { get; set; }

    public string? UserAgent { get; set; }
    public DateTime CreatedAt { get; set; }
}
