import { useQuery } from '@tanstack/react-query';
import { qualityDashboardApi } from '../api/qualityDashboardApi';
import { ROLES } from '@/constants/roles';

/**
 * Hook to fetch real backend data for Quality Engineer Dashboard
 */
export function useQualityDashboardData(userRole, projectId = 1) {
  const isQualityEngineer = userRole === ROLES.QUALITY_ENGINEER;

  return useQuery({
    queryKey: ['quality-dashboard-data', projectId],
    queryFn: () => qualityDashboardApi.getQualityDashboardData(projectId),
    enabled: isQualityEngineer,
    staleTime: 30 * 1000, // 30 seconds
    refetchOnWindowFocus: true,
  });
}

