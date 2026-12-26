
using Core.Application.Interfaces;
using Core.Domain.Entities;
using Core.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Core.Infrastructure.Repositories;

public class RefreshTokenRepository : IRefreshTokenRepository
{
    private readonly BuildFlowDbContext _context;

    public RefreshTokenRepository(BuildFlowDbContext context)
    {
        _context = context;
    }

    public async Task<RefreshToken?> GetByTokenHashAsync(string tokenHash)
    {
        return await _context.RefreshTokens.AsNoTracking()
            .FirstOrDefaultAsync(rt => rt.TokenHash == tokenHash);
    }

    public async Task AddAsync(RefreshToken refreshToken)
    {
        _context.RefreshTokens.Add(refreshToken);
        await _context.SaveChangesAsync();
    }

    public async Task UpdateAsync(RefreshToken refreshToken)
    {
        await _context.SaveChangesAsync();
    }

    public async Task RevokeFamilyAsync(Guid familyId, DateTime revokedAtUtc)
    {
        await _context.RefreshTokens
            .Where(rt => rt.FamilyId == familyId &&
                         rt.RevokedAtUtc == null)
            .ExecuteUpdateAsync(setters => setters
                .SetProperty(rt => rt.RevokedAtUtc, revokedAtUtc));
    }

    public async Task<bool> TryRotateAsync(string currentTokenHash, RefreshToken replacementToken, DateTime nowUtc)
    {
        await using var transaction = await _context.Database.BeginTransactionAsync();

        var affectedRows = await _context.RefreshTokens
            .Where(rt =>
                rt.TokenHash == currentTokenHash &&
                rt.RevokedAtUtc == null &&
                rt.ExpiresAtUtc > nowUtc)
            .ExecuteUpdateAsync(setters => setters
                .SetProperty(rt => rt.RevokedAtUtc, nowUtc)
                .SetProperty(
                    rt => rt.ReplacedByTokenHash,
                    replacementToken.TokenHash));

        if (affectedRows != 1)
        {
            await transaction.RollbackAsync();
            return false;
        }

        await _context.RefreshTokens.AddAsync(replacementToken);
        await _context.SaveChangesAsync();

        await transaction.CommitAsync();

        return true;
    }
}
