using Core.Application.DTOs.Comments;
using Core.Application.DTOs.Common;
using Core.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace Core.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class CommentsController : ControllerBase
{
    private readonly ICommentService _commentService;

    public CommentsController(ICommentService commentService)
    {
        _commentService = commentService;
    }

    [HttpGet("task/{taskId:guid}")]
    public async Task<IActionResult> GetByTaskId(Guid taskId)
    {
        try
        {
            var userId = GetCurrentUserId();

            var comments = await _commentService.GetByTaskIdAsync(
                taskId, userId);

            return Ok(ApiResponseFactory.Success(200,
                "Comments retrieved successfully.", comments));
        }
        catch (Exception ex)
        {
            return HandleException(ex);
        }
    }

    [HttpPost("task/{taskId:guid}")]
    public async Task<IActionResult> Create(
        Guid taskId, [FromBody] CreateCommentRequest request)
    {
        try
        {
            var userId = GetCurrentUserId();

            var comment = await _commentService.CreateAsync(
                taskId, request, userId);

            return Ok(ApiResponseFactory.Success(200,
                "Comment added successfully.", comment));
        }
        catch (Exception ex)
        {
            return HandleException(ex);
        }
    }

    [HttpPut("{commentId:guid}")]
    public async Task<IActionResult> Update(
        Guid commentId, [FromBody] UpdateCommentRequest request)
    {
        try
        {
            var userId = GetCurrentUserId();

            var comment = await _commentService.UpdateAsync(
                commentId, request, userId);

            return Ok(ApiResponseFactory.Success(200,
                "Comment updated successfully.", comment));
        }
        catch (Exception ex)
        {
            return HandleException(ex);
        }
    }

    [HttpDelete("{commentId:guid}")]
    public async Task<IActionResult> Delete(Guid commentId)
    {
        try
        {
            var userId = GetCurrentUserId();

            await _commentService.DeleteAsync(commentId, userId);

            return Ok(ApiResponseFactory.Success(200,
                "Comment deleted successfully.", (object?)null));
        }
        catch (Exception ex)
        {
            return HandleException(ex);
        }
    }

    private Guid GetCurrentUserId()
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);

        if (!Guid.TryParse(userId, out var parsedUserId))
            throw new UnauthorizedAccessException("Invalid user identity.");

        return parsedUserId;
    }

    private IActionResult HandleException(Exception ex)
    {
        return ex switch
        {
            UnauthorizedAccessException =>
                StatusCode(403, ApiResponseFactory.Failure<object>(403, ex.Message)),

            KeyNotFoundException =>
                NotFound(ApiResponseFactory.Failure<object>(404, ex.Message)),

            ArgumentException =>
                BadRequest(ApiResponseFactory.Failure<object>(400, ex.Message)),

            _ => StatusCode(500,
                ApiResponseFactory.Failure<object>(500, "An unexpected error occurred."))
        };
    }
}