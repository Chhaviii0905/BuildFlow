namespace Core.Application.DTOs.Common;

public static class ApiResponseFactory
{
    public static ApiResponse<T> Success<T>(
        int status,
        string message,
        T data)
    {
        return new ApiResponse<T>
        {
            Status = status,
            Message = message,
            Success = true,
            Data = data
        };
    }

    public static ApiResponse<T> Failure<T>(
        int status,
        string message,
        T? data = default)
    {
        return new ApiResponse<T>
        {
            Status = status,
            Message = message,
            Success = false,
            Data = data
        };
    }
}