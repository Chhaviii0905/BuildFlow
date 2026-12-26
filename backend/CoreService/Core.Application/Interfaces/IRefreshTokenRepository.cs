
using Core.Domain.Entities;

namespace Core.Application.Interfaces;

public interface IRefreshTokenRepository
{
    Task<RefreshToken?> GetByTokenHashAsync(string tokenHash);

    Task AddAsync(RefreshToken refreshToken);

    Task UpdateAsync(RefreshToken refreshToken);

    Task RevokeFamilyAsync(Guid familyId, DateTime revokedAtUtc);

    Task<bool> TryRotateAsync(string currentTokenHash, RefreshToken replacementToken, DateTime nowUtc);
}
