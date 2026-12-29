using Core.Application.DTOs.Auth;
using Core.Application.DTOs.Common;
using Core.Application.Exceptions;
using Core.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Core.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly IAuthService _authService;

    public AuthController(IAuthService authService)
    {
        _authService = authService;
    }

    [HttpPost("register")]
    public async Task<IActionResult> Register(
        [FromBody] RegisterRequest request)
    {
        try
        {
            var result = await _authService.RegisterAsync(request);

            return StatusCode(201, ApiResponseFactory.Success(201, "User registered successfully.", result));
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new
            {
                status = 400,
                message = ex.Message,
                success = false,
                data = (object?)null
            });
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(ApiResponseFactory.Failure<object>(409, ex.Message));
        }
    }


    [HttpPost("login")]
    public async Task<IActionResult> Login(LoginRequest request)
    {
        try
        {
            var result = await _authService.LoginAsync(request);

            Response.Cookies.Append(
                "buildflow_refresh",
                result.RefreshToken,
                new CookieOptions
                {
                    HttpOnly = true,
                    Secure = true,
                    SameSite = SameSiteMode.Strict,
                    Expires = result.RefreshTokenExpiresAtUtc,
                    Path = "/api/Auth",
                    IsEssential = true
                });

            return Ok(ApiResponseFactory.Success(
                200,
                "Login successful.",
                result.LoginResponse));
        }
        catch (UnauthorizedAccessException ex)
        {
            return Unauthorized(
                ApiResponseFactory.Failure<object>(401, ex.Message));
        }
    }

    [AllowAnonymous]
    [HttpPost("refresh")]
    public async Task<IActionResult> Refresh()
    {
        try
        {
            Request.Cookies.TryGetValue(
                "buildflow_refresh", out var refreshToken);

            var result = await _authService.RefreshAsync(refreshToken!);

            SetRefreshTokenCookie(
                result.RefreshToken,
                result.RefreshTokenExpiresAtUtc);

            return Ok(ApiResponseFactory.Success(
                200,
                "Token refreshed successfully.",
                result.LoginResponse));
        }
        catch (RefreshTokenConflictException ex)
        {
            return Conflict(
                ApiResponseFactory.Failure<object>(409, ex.Message));
        }
        catch (UnauthorizedAccessException ex)
        {
            // Clear only genuinely invalid or expired sessions.
            ClearRefreshTokenCookie();

            return Unauthorized(
                ApiResponseFactory.Failure<object>(401, ex.Message));
        }
    }

    [AllowAnonymous]
    [HttpPost("logout")]
    public async Task<IActionResult> Logout()
    {
        try
        {
            Request.Cookies.TryGetValue(
                "buildflow_refresh", out var refreshToken);

            await _authService.LogoutAsync(refreshToken);

            ClearRefreshTokenCookie();

            return Ok(ApiResponseFactory.Success(
                200,
                "Logged out successfully.",
                (object?)null));
        }
        catch (Exception)
        {
            ClearRefreshTokenCookie();

            throw;
        }
    }

    private void SetRefreshTokenCookie(
    string refreshToken,
    DateTime expiresAtUtc)
    {
        Response.Cookies.Append(
            "buildflow_refresh",
            refreshToken,
            new CookieOptions
            {
                HttpOnly = true,
                Secure = true,
                SameSite = SameSiteMode.Strict,
                Expires = expiresAtUtc,
                Path = "/api/Auth",
                IsEssential = true
            });
    }

    private void ClearRefreshTokenCookie()
    {
        Response.Cookies.Delete(
            "buildflow_refresh",
            new CookieOptions
            {
                HttpOnly = true,
                Secure = true,
                SameSite = SameSiteMode.Strict,
                Path = "/api/Auth"
            });
    }
}
