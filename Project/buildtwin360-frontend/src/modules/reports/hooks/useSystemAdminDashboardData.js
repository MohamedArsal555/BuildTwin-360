import { useQuery } from '@tanstack/react-query';
import { systemAdminDashboardApi } from '../api/systemAdminDashboardApi';
import { ROLES } from '@/constants/roles';

/**
 * Hook to fetch real backend data for System Administrator Dashboard
 */
export function useSystemAdminDashboardData(userRole, projectId = 1) {
  const isSystemAdmin = userRole === ROLES.SYSTEM_ADMIN || userRole === ROLES.ADMIN;

  return useQuery({
    queryKey: ['system-admin-dashboard-data', projectId],
    queryFn: () => systemAdminDashboardApi.getSystemAdminDashboardData(projectId),
    enabled: isSystemAdmin,
    staleTime: 30 * 1000, // 30 seconds
    refetchOnWindowFocus: true,
  });
}

