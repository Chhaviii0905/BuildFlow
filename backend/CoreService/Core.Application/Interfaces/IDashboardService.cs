using Core.Application.DTOs.Dashboard;

namespace Core.Application.Interfaces;

public interface IDashboardService
{
    Task<DashboardSummaryResponse> GetSummaryAsync(Guid userId);
}