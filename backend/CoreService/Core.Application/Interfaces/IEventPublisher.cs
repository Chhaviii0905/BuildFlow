
namespace Core.Application.Interfaces;

public interface IEventPublisher
{
    Task PublishAsync<T>(
        T eventMessage,
        string routingKey,
        CancellationToken cancellationToken = default);
}
