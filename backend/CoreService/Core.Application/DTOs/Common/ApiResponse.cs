
namespace Core.Application.DTOs.Common;

public class ApiResponse<T>
{
    public int Status { get; set; }

    public string Message { get; set; } = string.Empty;

    public bool Success { get; set; }

    public T? Data { get; set; }
}
