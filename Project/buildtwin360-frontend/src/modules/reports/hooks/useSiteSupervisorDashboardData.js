import { useQuery } from '@tanstack/react-query';
import { siteSupervisorDashboardApi } from '../api/siteSupervisorDashboardApi';
import { ROLES } from '@/constants/roles';

/**
 * Hook to fetch real backend data for Site Supervisor Dashboard
 */
export function useSiteSupervisorDashboardData(userRole, projectId = 1) {
  const isSiteSupervisor = userRole === ROLES.SITE_SUPERVISOR;

  return useQuery({
    queryKey: ['site-supervisor-dashboard-data', projectId],
    queryFn: () => siteSupervisorDashboardApi.getSiteSupervisorDashboardData(projectId),
    enabled: isSiteSupervisor,
    staleTime: 30 * 1000, // 30 seconds
    refetchOnWindowFocus: true,
  });
}

