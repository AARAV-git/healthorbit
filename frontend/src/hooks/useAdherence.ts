import { useQuery } from '@tanstack/react-query';
import { getAdherence } from '@/api/adherence';

export function useAdherence(patientId: string | undefined, days = 30) {
  return useQuery({
    queryKey: ['adherence', patientId, days],
    queryFn: () => getAdherence(patientId as string, days),
    enabled: !!patientId,
  });
}
