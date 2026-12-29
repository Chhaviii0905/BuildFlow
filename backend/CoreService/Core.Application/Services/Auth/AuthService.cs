using Core.Application.DTOs.Auth;
using Core.Application.Exceptions;
using Core.Application.Interfaces;
using Core.Domain.Entities;
using Microsoft.Extensions.Configuration;

namespace Core.Application.Services.Auth;

public class AuthService : IAuthService
{
    private readonly IUserRepository _userRepository;
    private readonly IPasswordHasher _passwordHasher;
    private readonly ITokenService _tokenService;
    private readonly IRefreshTokenRepository _refreshTokenRepository;
    private readonly IConfiguration _configuration;

    public AuthService(
        IUserRepository userRepository,
        IPasswordHasher passwordHasher,
        ITokenService tokenService,
        IRefreshTokenRepository refreshTokenRepository,
        IConfiguration configuration)
    {
        _userRepository = userRepository;
        _passwordHasher = passwordHasher;
        _tokenService = tokenService;
        _refreshTokenRepository = refreshTokenRepository;
        _configuration = configuration;
    }

    public async Task<RegisterResponse> RegisterAsync(
        RegisterRequest request)
    {
        var email = request.Email.Trim().ToLowerInvariant();

        var existingUser =
            await _userRepository.GetByEmailAsync(email);

        if (existingUser != null)
        {
            throw new InvalidOperationException(
                "An account with this email already exists.");
        }

        var user = new User
        {
            Id = Guid.NewGuid(),
            FullName = request.FullName.Trim(),
            Email = email,
            CreatedAtUtc = DateTime.UtcNow,
            IsActive = true
        };

        ValidatePassword(request.Password);

        user.PasswordHash =
            _passwordHasher.HashPassword(user, request.Password);

        await _userRepository.AddAsync(user);

        return new RegisterResponse
        {
            Id = user.Id,
            FullName = user.FullName,
            Email = user.Email,
            CreatedAtUtc = user.CreatedAtUtc
        };
    }

    private static void ValidatePassword(string password)
    {
        if (string.IsNullOrWhiteSpace(password) || password.Length < 8)
            throw new ArgumentException(
                "Password must contain at least 8 characters.");

        if (password.Length > 50)
            throw new ArgumentException(
                "Password cannot exceed 50 characters.");

        if (!password.Any(char.IsUpper))
            throw new ArgumentException(
                "Password must contain at least one uppercase letter.");

        if (!password.Any(char.IsLower))
            throw new ArgumentException(
                "Password must contain at least one lowercase letter.");

        if (!password.Any(c => c >= '0' && c <= '9'))
            throw new ArgumentException(
                "Password must contain at least one number.");

        if (!password.Any(c => char.IsPunctuation(c) || char.IsSymbol(c)))
            throw new ArgumentException(
                "Password must contain at least one special character.");
    }

    public async Task<AuthSessionResult> LoginAsync(LoginRequest request)
    {
        var email = request.Email.Trim().ToLowerInvariant();

        var user = await _userRepository.GetByEmailAsync(email);

        if (user == null ||
            !user.IsActive ||
            !_passwordHasher.VerifyPassword(user, request.Password))
        {
            throw new UnauthorizedAccessException(
                "Invalid email or password.");
        }

        var accessToken = _tokenService.CreateAccessToken(user);

        if (!int.TryParse(
                _configuration["Jwt:RefreshTokenExpiryDays"],
                out var refreshTokenExpiryDays) ||
            refreshTokenExpiryDays <= 0)
        {
            throw new InvalidOperationException(
                "Refresh token expiry must be a valid positive integer.");
        }

        var refreshToken = _tokenService.GenerateRefreshToken();
        var tokenHash = _tokenService.HashRefreshToken(refreshToken);

        var now = DateTime.UtcNow;

        var refreshTokenEntity = new RefreshToken
        {
            Id = Guid.NewGuid(),
            UserId = user.Id,
            TokenHash = tokenHash,
            FamilyId = Guid.NewGuid(),
            CreatedAtUtc = now,
            ExpiresAtUtc = now.AddDays(refreshTokenExpiryDays)
        };

        await _refreshTokenRepository.AddAsync(refreshTokenEntity);

        var loginResponse = new LoginResponse
        {
            Id = user.Id,
            FullName = user.FullName,
            Email = user.Email,
            AccessToken = accessToken.Token,
            ExpiresAtUtc = accessToken.ExpiresAtUtc
        };

        return new AuthSessionResult
        {
            LoginResponse = loginResponse,
            RefreshToken = refreshToken,
            RefreshTokenExpiresAtUtc = refreshTokenEntity.ExpiresAtUtc
        };
    }

    public async Task<AuthSessionResult> RefreshAsync(string refreshToken)
    {
        if (string.IsNullOrWhiteSpace(refreshToken))
            throw new UnauthorizedAccessException("Refresh token is missing.");

        var currentHash = _tokenService.HashRefreshToken(refreshToken);

        var existingToken =
            await _refreshTokenRepository.GetByTokenHashAsync(currentHash);

        if (existingToken == null)
            throw new UnauthorizedAccessException("Invalid refresh token.");

        var now = DateTime.UtcNow;

        // Allow a short grace period for concurrent refresh requests.
        var concurrencyGracePeriod = TimeSpan.FromSeconds(10);

        // A previously rotated token is being reused.
        if (existingToken.RevokedAtUtc != null)
        {
            if (existingToken.ReplacedByTokenHash != null)
            {
                if (now - existingToken.RevokedAtUtc.Value <= concurrencyGracePeriod)
                    throw new RefreshTokenConflictException("Token was just rotated.");

                await _refreshTokenRepository.RevokeFamilyAsync(
                    existingToken.FamilyId, now);
            }

            throw new UnauthorizedAccessException("Please log in again.");
        }

        if (existingToken.ExpiresAtUtc <= now)
            throw new UnauthorizedAccessException("Refresh token has expired.");

        var user = await _userRepository.GetByIdAsync(existingToken.UserId);

        if (user == null || !user.IsActive)
            throw new UnauthorizedAccessException("User account is unavailable.");

        if (!int.TryParse(
                _configuration["Jwt:RefreshTokenExpiryDays"],
                out var expiryDays) || expiryDays <= 0)
        {
            throw new InvalidOperationException(
                "Refresh token expiry must be a valid positive integer.");
        }

        var newRefreshToken = _tokenService.GenerateRefreshToken();

        var newRefreshTokenHash =
            _tokenService.HashRefreshToken(newRefreshToken);

        var replacementToken = new RefreshToken
        {
            Id = Guid.NewGuid(),
            UserId = user.Id,
            TokenHash = newRefreshTokenHash,
            FamilyId = existingToken.FamilyId,
            CreatedAtUtc = now,
            ExpiresAtUtc = now.AddDays(expiryDays)
        };

        var rotated = await _refreshTokenRepository.TryRotateAsync(
            currentHash, replacementToken, now);

        if (!rotated)
        {
            // Another request may have successfully rotated this token.
            // Do not revoke the family immediately because this may be
            // a legitimate concurrent refresh request.
            throw new UnauthorizedAccessException(
                "Refresh token was already rotated. Please retry with the latest session.");
        }

        var accessToken = _tokenService.CreateAccessToken(user);

        return new AuthSessionResult
        {
            LoginResponse = new LoginResponse
            {
                Id = user.Id,
                FullName = user.FullName,
                Email = user.Email,
                AccessToken = accessToken.Token,
                ExpiresAtUtc = accessToken.ExpiresAtUtc
            },
            RefreshToken = newRefreshToken,
            RefreshTokenExpiresAtUtc = replacementToken.ExpiresAtUtc
        };
    }

    public async Task LogoutAsync(string? refreshToken)
    {
        if (string.IsNullOrWhiteSpace(refreshToken))
            return;

        var tokenHash = _tokenService.HashRefreshToken(refreshToken);

        var token = await _refreshTokenRepository
            .GetByTokenHashAsync(tokenHash);

        if (token == null)
            return;

        await _refreshTokenRepository.RevokeFamilyAsync(
            token.FamilyId, DateTime.UtcNow);
    }
}