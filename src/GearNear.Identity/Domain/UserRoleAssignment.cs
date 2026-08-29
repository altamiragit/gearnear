namespace GearNear.Identity.Domain;

public class UserRoleAssignment
{
    public Guid UserId { get; set; }
    public short RoleId { get; set; }
    public DateTime AssignedAt { get; set; }

    public User User { get; set; } = null!;
    public Role Role { get; set; } = null!;
}
