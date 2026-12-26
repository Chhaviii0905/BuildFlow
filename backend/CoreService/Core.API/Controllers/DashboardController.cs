using System.Security.Claims;
using Core.Application.DTOs.Common;
using Core.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Core.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class DashboardController : ControllerBase
{
    private readonly IDashboardService _dashboardService;

    public DashboardController(IDashboardService dashboardService)
    {
        _dashboardService = dashboardService;
    }

    [HttpGet("summary")]
    public async Task<IActionResult> GetSummary()
    {
        var userIdClaim = User.FindFirstValue(
            ClaimTypes.NameIdentifier);

        if (!Guid.TryParse(userIdClaim, out var userId))
        {
            return Unauthorized(
                ApiResponseFactory.Failure<object>(
                    401,
                    "Invalid user authentication."));
        }

        try
        {
            var summary = await _dashboardService.GetSummaryAsync(userId);

            return Ok(ApiResponseFactory.Success(
                    200,
                    "Dashboard summary retrieved successfully.",
                    summary));
        }
        catch (ArgumentException ex)
        {
            return BadRequest(
                ApiResponseFactory.Failure<object>(400, ex.Message));
        }
    }
}