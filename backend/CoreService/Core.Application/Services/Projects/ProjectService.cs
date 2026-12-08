using Core.Application.DTOs.Projects;
using Core.Application.Interfaces;
using Core.Domain.Entities;
using Core.Domain.Enums;

namespace Core.Application.Services.Projects;

public class ProjectService : IProjectService
{
    private readonly IProjectRepository _projectRepository;
    private readonly IUserRepository _userRepository;

    public ProjectService(IProjectRepository projectRepository, IUserRepository userRepository)
    {
        _projectRepository = projectRepository;
        _userRepository = userRepository;
    }

    public async Task<ProjectResponse> CreateAsync(
        CreateProjectRequest request,
        Guid ownerId)
    {
        var project = new Project
        {
            Id = Guid.NewGuid(),
            Name = request.Name.Trim(),
            Description = request.Description.Trim(),
            OwnerId = ownerId,
            CreatedAtUtc = DateTime.UtcNow
        };

        var ownerMembership = new ProjectMember
        {
            Id = Guid.NewGuid(),
            ProjectId = project.Id,
            UserId = ownerId,
            Role = ProjectRole.Admin,
            JoinedAtUtc = DateTime.UtcNow
        };

        var createdProject = await _projectRepository.CreateAsync(
            project,
            ownerMembership
        );

        return new ProjectResponse
        {
            Id = createdProject.Id,
            Name = createdProject.Name,
            Description = createdProject.Description,
            OwnerId = createdProject.OwnerId,
            CreatedAtUtc = createdProject.CreatedAtUtc
        };
    }

    public async Task<IReadOnlyList<ProjectResponse>> GetMyProjectsAsync(
    Guid userId)
    {
        var projects = await _projectRepository.GetByUserIdAsync(userId);

        return projects.Select(MapToResponse).ToList();
    }

    public async Task<ProjectResponse?> GetByIdAsync(
        Guid projectId,
        Guid userId)
    {
        var project = await _projectRepository.GetByIdForUserAsync(
            projectId,
            userId);

        return project is null ? null : MapToResponse(project);
    }

    private static ProjectResponse MapToResponse(Project project)
    {
        return new ProjectResponse
        {
            Id = project.Id,
            Name = project.Name,
            Description = project.Description,
            OwnerId = project.OwnerId,
            CreatedAtUtc = project.CreatedAtUtc
        };
    }

    public async Task<IReadOnlyList<ProjectMemberResponse>> GetMembersAsync(
    Guid projectId,
    Guid requestingUserId)
    {
        var requestingMember = await _projectRepository
            .GetProjectMemberAsync(projectId, requestingUserId);

        if (requestingMember == null)
            throw new UnauthorizedAccessException(
                "You are not a member of this project.");

        var members = await _projectRepository
            .GetProjectMembersAsync(projectId);

        return members.Select(MapMemberToResponse).ToList();
    }

    public async Task<ProjectMemberResponse> AddMemberAsync(
        Guid projectId,
        AddProjectMemberRequest request,
        Guid requestingUserId)
    {
        var requestingMember = await _projectRepository
            .GetProjectMemberAsync(projectId, requestingUserId);

        if (requestingMember == null)
            throw new UnauthorizedAccessException(
                "You are not a member of this project.");

        if (requestingMember.Role != ProjectRole.Admin)
            throw new UnauthorizedAccessException(
                "Only project admins can add members.");

        if (request.Role != ProjectRole.Member &&
            request.Role != ProjectRole.Viewer)
        {
            throw new ArgumentException(
                "Only Member and Viewer roles can be assigned.");
        }

        var email = request.Email.Trim().ToLowerInvariant();

        var user = await _userRepository.GetByEmailAsync(email);

        if (user == null)
            throw new KeyNotFoundException(
                "No registered user exists with this email.");

        var existingMember = await _projectRepository
            .GetProjectMemberAsync(projectId, user.Id);

        if (existingMember != null)
            throw new InvalidOperationException(
                "This user is already a member of the project.");

        var member = new ProjectMember
        {
            Id = Guid.NewGuid(),
            ProjectId = projectId,
            UserId = user.Id,
            Role = request.Role,
            JoinedAtUtc = DateTime.UtcNow
        };

        await _projectRepository.AddProjectMemberAsync(member);

        member.User = user;

        return MapMemberToResponse(member);
    }

    private static ProjectMemberResponse MapMemberToResponse(
        ProjectMember member)
    {
        return new ProjectMemberResponse
        {
            Id = member.Id,
            UserId = member.UserId,
            FullName = member.User?.FullName ?? string.Empty,
            Email = member.User?.Email ?? string.Empty,
            Role = member.Role,
            JoinedAtUtc = member.JoinedAtUtc
        };
    }
}