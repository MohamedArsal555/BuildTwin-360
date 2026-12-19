import { useQuery } from '@tanstack/react-query';
import { siteEngineerDashboardApi } from '../api/siteEngineerDashboardApi';
import { ROLES } from '@/constants/roles';

/**
 * Hook to fetch real backend data for Site Engineer Dashboard
 */
export function useSiteEngineerDashboardData(userRole, projectId = 1) {
  const isSiteEngineer = userRole === ROLES.SITE_ENGINEER;

  return useQuery({
    queryKey: ['site-engineer-dashboard-data', projectId],
    queryFn: () => siteEngineerDashboardApi.getSiteEngineerDashboardData(projectId),
    enabled: isSiteEngineer,
    staleTime: 30 * 1000, // 30 seconds
    refetchOnWindowFocus: true,
  });
}

