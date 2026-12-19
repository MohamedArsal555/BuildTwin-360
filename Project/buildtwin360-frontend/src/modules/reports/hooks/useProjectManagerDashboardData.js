import { useQuery } from '@tanstack/react-query';
import { projectManagerDashboardApi } from '../api/projectManagerDashboardApi';
import { ROLES } from '@/constants/roles';

/**
 * Hook to fetch real backend data for Project Manager Dashboard
 */
export function useProjectManagerDashboardData(userRole, projectId = 1) {
  const isProjectManager = userRole === ROLES.PROJECT_MANAGER;

  return useQuery({
    queryKey: ['project-manager-dashboard-data', projectId],
    queryFn: () => projectManagerDashboardApi.getProjectManagerDashboardData(projectId),
    enabled: isProjectManager,
    staleTime: 30 * 1000, // 30 seconds
    refetchOnWindowFocus: true,
  });
}

