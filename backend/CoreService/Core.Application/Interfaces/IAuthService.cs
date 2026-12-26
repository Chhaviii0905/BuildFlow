using Core.Application.DTOs.Auth;

namespace Core.Application.Interfaces;

public interface IAuthService
{
    Task<RegisterResponse> RegisterAsync(RegisterRequest request);

    Task<AuthSessionResult> LoginAsync(LoginRequest request);

    Task<AuthSessionResult> RefreshAsync(string refreshToken);

    Task LogoutAsync(string? refreshToken);
}