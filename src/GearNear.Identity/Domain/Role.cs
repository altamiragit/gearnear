namespace GearNear.Identity.Domain;

public class Role
{
    public short Id { get; set; }
    public string Name { get; set; } = string.Empty;

    public ICollection<UserRoleAssignment> UserAssignments { get; set; } = new List<UserRoleAssignment>();
}
