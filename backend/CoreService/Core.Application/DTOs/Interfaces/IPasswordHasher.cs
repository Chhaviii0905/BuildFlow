using Core.Domain.Entities;

namespace Core.Application.Interfaces;

public interface IPasswordHasher
{
    string HashPassword(User user, string password);
}