import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getTodayDoses, markMissed, markTaken } from '@/api/doses';
import { POLL_MS, type ReasonCode } from '@/config/constants';

/** Today's doses. Refetches every minute so the patient screen stays current. */
export function useTodayDoses(patientId?: string) {
  return useQuery({
    queryKey: ['doses', 'today', patientId ?? 'me'],
    queryFn: () => getTodayDoses(patientId),
    refetchInterval: POLL_MS.doses,
    refetchOnWindowFocus: true,
  });
}

export function useDoseActions() {
  const qc = useQueryClient();
  const invalidate = () => {
    void qc.invalidateQueries({ queryKey: ['doses'] });
    void qc.invalidateQueries({ queryKey: ['adherence'] });
  };
  const taken = useMutation({ mutationFn: (id: string) => markTaken(id), onSuccess: invalidate });
  const missed = useMutation({
    mutationFn: (v: { id: string; reasonCode: ReasonCode; reasonNote?: string }) => markMissed(v.id, { reasonCode: v.reasonCode, reasonNote: v.reasonNote }),
    onSuccess: invalidate,
  });
  return { taken, missed };
}
