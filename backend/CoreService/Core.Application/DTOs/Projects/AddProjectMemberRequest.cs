using System.ComponentModel.DataAnnotations;
using Core.Domain.Enums;

namespace Core.Application.DTOs.Projects;

public class AddProjectMemberRequest
{
    [Required]
    [EmailAddress]
    public string Email { get; set; } = string.Empty;

    [Required]
    public ProjectRole Role { get; set; }
}