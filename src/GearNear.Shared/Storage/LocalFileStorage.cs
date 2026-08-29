using Microsoft.Extensions.Configuration;

namespace GearNear.Shared.Storage;

public sealed class LocalFileStorage : IFileStorage
{
    private readonly string _basePath;
    private readonly string _baseUrl;

    public LocalFileStorage(IConfiguration configuration)
    {
        _basePath = configuration["FileStorage:BasePath"] ?? throw new InvalidOperationException("FileStorage:BasePath is not configured.");
        _baseUrl = configuration["FileStorage:BaseUrl"] ?? throw new InvalidOperationException("FileStorage:BaseUrl is not configured.");
    }

    public async Task<string> StoreAsync(Stream content, string fileName, string contentType, CancellationToken ct = default)
    {
        var relativePath = Path.Combine(DateTime.UtcNow.ToString("yyyy/MM/dd"), Guid.NewGuid().ToString("N") + Path.GetExtension(fileName));
        var fullPath = Path.Combine(_basePath, relativePath);

        Directory.CreateDirectory(Path.GetDirectoryName(fullPath)!);

        await using var fileStream = new FileStream(fullPath, FileMode.Create, FileAccess.Write, FileShare.None);
        await content.CopyToAsync(fileStream, ct);

        return relativePath.Replace('\\', '/');
    }

    public Task DeleteAsync(string path, CancellationToken ct = default)
    {
        var fullPath = Path.Combine(_basePath, path);
        if (File.Exists(fullPath))
        {
            File.Delete(fullPath);
        }
        return Task.CompletedTask;
    }

    public string GetPublicUrl(string path)
    {
        return $"{_baseUrl.TrimEnd('/')}/{path.TrimStart('/')}";
    }
}
