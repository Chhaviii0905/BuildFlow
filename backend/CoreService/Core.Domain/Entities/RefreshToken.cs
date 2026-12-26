
namespace Core.Domain.Entities;

public class RefreshToken
{
    public Guid Id { get; set; }

    public Guid UserId { get; set; }

    // Store the hash, never the original refresh token.
    public string TokenHash { get; set; } = string.Empty;

    // Groups rotated tokens belonging to the same login session.
    public Guid FamilyId { get; set; }

    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;

    public DateTime ExpiresAtUtc { get; set; }

    public DateTime? RevokedAtUtc { get; set; }

    // Hash of the token that replaced this token.
    public string? ReplacedByTokenHash { get; set; }

    public User? User { get; set; }
}
