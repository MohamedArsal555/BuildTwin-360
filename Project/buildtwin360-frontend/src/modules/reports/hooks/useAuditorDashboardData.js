import { useQuery } from '@tanstack/react-query';
import { auditorDashboardApi } from '../api/auditorDashboardApi';
import { ROLES } from '@/constants/roles';

/**
 * Hook to fetch real backend data for Auditor / Reviewer Dashboard
 */
export function useAuditorDashboardData(userRole, projectId = 1) {
  const isAuditor = userRole === ROLES.AUDITOR;

  return useQuery({
    queryKey: ['auditor-dashboard-data', projectId],
    queryFn: () => auditorDashboardApi.getAuditorDashboardData(projectId),
    enabled: isAuditor,
    staleTime: 30 * 1000, // 30 seconds
    refetchOnWindowFocus: true,
  });
}

