import { useQuery } from '@tanstack/react-query';
import { directorDashboardApi } from '../api/directorDashboardApi';
import { ROLES } from '@/constants/roles';

/**
 * Hook to fetch real backend data for Director Management Dashboard
 */
export function useDirectorDashboardData(userRole, projectId = 1) {
  const isDirector = userRole === ROLES.DIRECTOR;

  return useQuery({
    queryKey: ['director-dashboard-data', projectId],
    queryFn: () => directorDashboardApi.getDirectorDashboardData(projectId),
    enabled: isDirector,
    staleTime: 30 * 1000, // 30 seconds
    refetchOnWindowFocus: true,
  });
}

