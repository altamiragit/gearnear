using GearNear.Notifications.Contracts;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace GearNear.Api.Controllers;

[ApiController]
[Route("api/v1/notifications")]
public class NotificationsController(INotificationsService notificationsService) : ControllerBase
{
    [HttpPost("queue")]
    [Authorize]
    public async Task<IActionResult> QueueNotification([FromBody] SendNotificationRequest request, CancellationToken ct)
    {
        await notificationsService.QueueNotificationAsync(request, ct);
        return Accepted();
    }

    [HttpGet("user/{userId:guid}")]
    [Authorize]
    public async Task<IActionResult> GetUserNotifications(Guid userId, [FromQuery] int limit = 20, CancellationToken ct = default)
    {
        var result = await notificationsService.GetUserNotificationsAsync(userId, limit, ct);
        return Ok(result);
    }
}
