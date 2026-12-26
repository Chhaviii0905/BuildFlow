namespace Core.Application.DTOs.Auth;

public class AuthSessionResult
{
    public LoginResponse LoginResponse { get; set; } = new();
    public string RefreshToken { get; set; } = string.Empty;
    public DateTime RefreshTokenExpiresAtUtc { get; set; }
}