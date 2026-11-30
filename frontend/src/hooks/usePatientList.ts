import { useQuery } from '@tanstack/react-query';
import { getPatientsSummary } from '@/api/adherence';
import { listLinks } from '@/api/careLinks';
import { POLL_MS } from '@/config/constants';

/** Patients a physician / caregiver / pharmacist cares for (ACTIVE links), with 7-day stats. */
export function usePatientList() {
  return useQuery({ queryKey: ['patients', 'summary'], queryFn: getPatientsSummary, refetchInterval: POLL_MS.patients });
}

/** All links where I am the linked user (includes PENDING invitations). */
export function useLinkedLinks() {
  return useQuery({ queryKey: ['links', 'linked'], queryFn: () => listLinks('linked') });
}
