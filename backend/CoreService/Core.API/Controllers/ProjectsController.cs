using System.Security.Claims;
using Core.API.Middleware;
using Core.Application.DTOs.Common;
using Core.Application.DTOs.Projects;
using Core.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Core.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class ProjectsController : ControllerBase
{
    private readonly IProjectService _projectService;

    public ProjectsController(IProjectService projectService)
    {
        _projectService = projectService;
    }

    [HttpPost]
    public async Task<IActionResult> Create(
        [FromBody] CreateProjectRequest request)
    {
        var userIdClaim = User.FindFirstValue(
            ClaimTypes.NameIdentifier
        );

        if (!Guid.TryParse(userIdClaim, out var ownerId))
        {
            return Unauthorized(
                ApiResponseFactory.Failure<object>(
                    401,
                    "Invalid user authentication."
                )
            );
        }

        var result = await _projectService.CreateAsync(
            request,
            ownerId
        );

        return StatusCode(
            201,
            ApiResponseFactory.Success(
                201,
                "Project created successfully.",
                result
            )
        );
    }

    [HttpGet]
    public async Task<IActionResult> GetMyProjects()
    {
        var userIdClaim = User.FindFirstValue(
            ClaimTypes.NameIdentifier);

        if (!Guid.TryParse(userIdClaim, out var userId))
        {
            return Unauthorized(
                ApiResponseFactory.Failure<object>(
                    401,
                    "Invalid user authentication."
                )
            );
        }

        var projects = await _projectService.GetMyProjectsAsync(userId);

        return Ok(
            ApiResponseFactory.Success(
                200,
                "Projects retrieved successfully.",
                projects
            )
        );
    }

    [HttpGet("{projectId:guid}")]
    public async Task<IActionResult> GetById(Guid projectId)
    {
        var userIdClaim = User.FindFirstValue(
            ClaimTypes.NameIdentifier);

        if (!Guid.TryParse(userIdClaim, out var userId))
        {
            return Unauthorized(
                ApiResponseFactory.Failure<object>(
                    401,
                    "Invalid user authentication."
                )
            );
        }

        var project = await _projectService.GetByIdAsync(
            projectId,
            userId);

        if (project is null)
        {
            return NotFound(
                ApiResponseFactory.Failure<object>(
                    404,
                    "Project not found."
                )
            );
        }

        return Ok(
            ApiResponseFactory.Success(
                200,
                "Project retrieved successfully.",
                project
            )
        );
    }

    [HttpGet("{projectId:guid}/members")]
    public async Task<IActionResult> GetMembers(Guid projectId)
    {
        var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);

        if (!Guid.TryParse(userIdClaim, out var userId))
        {
            return Unauthorized(
                ApiResponseFactory.Failure<object>(
                    401, "Invalid user identity."));
        }

        try
        {
            var members = await _projectService.GetMembersAsync(
                projectId, userId);

            return Ok(ApiResponseFactory.Success(
                200, "Project members retrieved successfully.", members));
        }
        catch (UnauthorizedAccessException ex)
        {
            return StatusCode(403,
                ApiResponseFactory.Failure<object>(403, ex.Message));
        }
    }

    [HttpPost("{projectId:guid}/members")]
    public async Task<IActionResult> AddMember(
        Guid projectId,
        [FromBody] AddProjectMemberRequest request)
    {
        var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);

        if (!Guid.TryParse(userIdClaim, out var userId))
        {
            return Unauthorized(
                ApiResponseFactory.Failure<object>(
                    401, "Invalid user identity."));
        }

        try
        {
            var member = await _projectService.AddMemberAsync(
                projectId, request, userId);

            return StatusCode(201,
                ApiResponseFactory.Success(
                    201, "Member added successfully.", member));
        }
        catch (UnauthorizedAccessException ex)
        {
            return StatusCode(403,
                ApiResponseFactory.Failure<object>(403, ex.Message));
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(
                ApiResponseFactory.Failure<object>(404, ex.Message));
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(
                ApiResponseFactory.Failure<object>(409, ex.Message));
        }
        catch (ArgumentException ex)
        {
            return BadRequest(
                ApiResponseFactory.Failure<object>(400, ex.Message));
        }
    }
}