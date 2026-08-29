using MediatR;

namespace GearNear.Shared.Events;

public sealed class MediatREventBus : IEventBus
{
    private readonly IMediator _mediator;

    public MediatREventBus(IMediator mediator)
    {
        _mediator = mediator;
    }

    public async Task PublishAsync<TEvent>(TEvent @event, CancellationToken ct = default) where TEvent : class
    {
        if (@event is INotification notification)
        {
            await _mediator.Publish(notification, ct);
        }
        else
        {
            throw new InvalidOperationException($"Event type {typeof(TEvent).Name} must implement MediatR.INotification to be published via MediatREventBus.");
        }
    }
}
