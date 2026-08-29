namespace GearNear.Shared.Storage;

public interface IFileStorage
{
    Task<string> StoreAsync(Stream content, string fileName, string contentType, CancellationToken ct = default);
    Task DeleteAsync(string path, CancellationToken ct = default);
    string GetPublicUrl(string path);
}
