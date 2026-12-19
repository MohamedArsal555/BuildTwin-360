import { useQuery } from '@tanstack/react-query';
import { dataAnalystDashboardApi } from '../api/dataAnalystDashboardApi';
import { ROLES } from '@/constants/roles';

/**
 * Hook to fetch real backend data for Data / Management Analyst Dashboard
 */
export function useDataAnalystDashboardData(userRole, projectId = 1) {
  const isDataAnalyst = userRole === ROLES.DATA_ANALYST;

  return useQuery({
    queryKey: ['data-analyst-dashboard-data', projectId],
    queryFn: () => dataAnalystDashboardApi.getDataAnalystDashboardData(projectId),
    enabled: isDataAnalyst,
    staleTime: 30 * 1000, // 30 seconds
    refetchOnWindowFocus: true,
  });
}

