import { useQuery } from '@tanstack/react-query';
import { procurementDashboardApi } from '../api/procurementDashboardApi';
import { ROLES } from '@/constants/roles';

/**
 * Hook to fetch real backend data for Procurement / Store Dashboard
 */
export function useProcurementDashboardData(userRole, projectId = 1) {
  const isProcurementStore = userRole === ROLES.PROCUREMENT_STORE;

  return useQuery({
    queryKey: ['procurement-dashboard-data', projectId],
    queryFn: () => procurementDashboardApi.getProcurementDashboardData(projectId),
    enabled: isProcurementStore,
    staleTime: 30 * 1000, // 30 seconds
    refetchOnWindowFocus: true,
  });
}

