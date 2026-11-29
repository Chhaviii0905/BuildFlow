using Core.Application.DTOs.Auth;
using Core.Application.DTOs.Common;
using Core.Application.Interfaces;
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
        catch (InvalidOperationException ex)
        {
            return Conflict(ApiResponseFactory.Failure<object>(409, ex.Message));
        }
    }
}
