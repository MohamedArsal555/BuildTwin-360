import { useQuery } from '@tanstack/react-query';
import { costCoordinatorDashboardApi } from '../api/costCoordinatorDashboardApi';
import { ROLES } from '@/constants/roles';

/**
 * Hook to fetch real backend data for Quantity / Cost Coordinator Dashboard
 */
export function useCostCoordinatorDashboardData(userRole, projectId = 1) {
  const isCostCoordinator =
    userRole === ROLES.COST_COORDINATOR || userRole === ROLES.QUANTITY_COST_COORDINATOR;

  return useQuery({
    queryKey: ['cost-coordinator-dashboard-data', projectId],
    queryFn: () => costCoordinatorDashboardApi.getCostCoordinatorDashboardData(projectId),
    enabled: isCostCoordinator,
    staleTime: 30 * 1000, // 30 seconds
    refetchOnWindowFocus: true,
  });
}

