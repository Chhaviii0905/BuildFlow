using System.Security.Claims;
using Core.Application.DTOs.Common;
using Core.Application.DTOs.Tasks;
using Core.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Core.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class TasksController : ControllerBase
{
    private readonly ITaskService _taskService;

    public TasksController(ITaskService taskService)
    {
        _taskService = taskService;
    }

    [HttpPost]
    public async Task<IActionResult> Create(
        [FromBody] CreateTaskRequest request)
    {
        // Extract the logged-in user's ID from JWT.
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
            var task = await _taskService.CreateAsync(
                request,
                userId);

            return StatusCode(
                201,
                ApiResponseFactory.Success(
                    201,
                    "Task created successfully.",
                    task));
        }
        catch (UnauthorizedAccessException ex)
        {
            return StatusCode(
                403,
                ApiResponseFactory.Failure<object>(
                    403,
                    ex.Message));
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ApiResponseFactory.Failure<object>(400, ex.Message));
        }
    }

    [HttpGet("project/{projectId:guid}")]
    public async Task<IActionResult> GetByProjectId(
    Guid projectId,
    [FromQuery] TaskFilterRequest filters)
    {
        var userIdClaim = User.FindFirstValue(
            ClaimTypes.NameIdentifier);

        if (!Guid.TryParse(userIdClaim, out var userId))
        {
            return Unauthorized(
                ApiResponseFactory.Failure<object>(
                    401, "Invalid user authentication."));
        }

        try
        {
            var tasks = await _taskService.GetByProjectIdAsync(
                projectId,
                userId,
                filters);

            return Ok(ApiResponseFactory.Success(
                200,
                "Project tasks retrieved successfully.",
                tasks));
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
        catch (ArgumentException ex)
        {
            return BadRequest(
                ApiResponseFactory.Failure<object>(400, ex.Message));
        }
    }


    [HttpPut("{taskId:guid}")]
    public async Task<IActionResult> Update(
    Guid taskId,
    [FromBody] UpdateTaskRequest request)
    {
        var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);

        if (!Guid.TryParse(userIdClaim, out var userId))
        {
            return Unauthorized(ApiResponseFactory.Failure<object>(401, "Invalid user authentication."));
        }

        try
        {
            var task = await _taskService.UpdateAsync(taskId, request, userId);

            return Ok(ApiResponseFactory.Success(200, "Task updated successfully.", task));
        }
        catch (UnauthorizedAccessException ex)
        {
            return StatusCode(403, ApiResponseFactory.Failure<object>(403, ex.Message));
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(ApiResponseFactory.Failure<object>(404, ex.Message));
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ApiResponseFactory.Failure<object>(400, ex.Message));
        }
    }


    [HttpPatch("{taskId:guid}/status")]
    public async Task<IActionResult> UpdateStatus(Guid taskId, [FromBody] UpdateTaskStatusRequest request)
    {
        var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);

        if (!Guid.TryParse(userIdClaim, out var userId))
        {
            return Unauthorized(ApiResponseFactory.Failure<object>(401, "Invalid user authentication."));
        }

        try
        {
            var task = await _taskService.UpdateStatusAsync(taskId, request, userId);

            return Ok(ApiResponseFactory.Success(200, "Task status updated successfully.", task));
        }
        catch (UnauthorizedAccessException ex)
        {
            return StatusCode(403, ApiResponseFactory.Failure<object>(403, ex.Message));
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(ApiResponseFactory.Failure<object>(404, ex.Message));
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ApiResponseFactory.Failure<object>(400, ex.Message));
        }
    }

    [HttpDelete("{taskId:guid}")]
    public async Task<IActionResult> Delete(Guid taskId)
    {
        var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);

        if (!Guid.TryParse(userIdClaim, out var userId))
        {
            return Unauthorized(
                ApiResponseFactory.Failure<object>(
                    401, "Invalid user authentication."));
        }

        try
        {
            await _taskService.DeleteAsync(taskId, userId);

            return Ok(ApiResponseFactory.Success<object>(
                200, "Task deleted successfully.", null));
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
        catch (ArgumentException ex)
        {
            return BadRequest(
                ApiResponseFactory.Failure<object>(400, ex.Message));
        }
    }
}
