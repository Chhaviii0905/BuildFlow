namespace Core.Application.Exceptions;

public class RefreshTokenConflictException : Exception
{
    public RefreshTokenConflictException(string message) : base(message)
    {
    }
}