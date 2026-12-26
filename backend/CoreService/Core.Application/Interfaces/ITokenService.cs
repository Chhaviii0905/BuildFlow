using Core.Application.DTOs.Auth;
using Core.Domain.Entities;

namespace Core.Application.Interfaces;

public interface ITokenService
{
    AccessTokenResult CreateAccessToken(User user);
    string GenerateRefreshToken();
    string HashRefreshToken(string refreshToken);
}