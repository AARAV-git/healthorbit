import type { ReasonCode, Relation } from '@/config/constants';

export type Role = 'PATIENT' | 'CAREGIVER' | 'PHYSICIAN' | 'PHARMACIST' | 'HOSPITAL_ADMIN';
export type LinkStatus = 'PENDING' | 'ACTIVE' | 'REVOKED';
export type ScheduleType = 'FIXED' | 'VARIABLE' | 'TAPERING' | 'PRN';
export type DoseStatus = 'SCHEDULED' | 'TAKEN' | 'MISSED';

export interface User {
  userId: string;
  name: string;
  role: Role;
  email?: string;
  phone?: string;
  language?: string;
  orgId?: string;
  consentAt?: string;
  createdAt?: string;
}

export interface UserLookup { userId: string; name: string; role: Role }

export interface Organization { orgId: string; type: 'HOSPITAL' | 'PHARMACY'; name: string; city?: string }

export interface CareLink {
  patientId: string;
  linkedUserId: string;
  relation: Relation;
  status: LinkStatus;
  notifyOnMissed: boolean;
  grantedAt?: string;
  /** Name of the *other* person in the link (backend-resolved) */
  name: string;
}

export interface ScheduleEntry { fromDay: number; toDay?: number; times: string[]; qty: number }

export interface Medication {
  medId?: string;
  name: string;
  strength?: string;
  form?: string;
  instructions?: string;
  scheduleType: ScheduleType;
  schedule: ScheduleEntry[];
}

export interface Prescription {
  patientId: string;
  prescriptionId: string;
  physicianId: string;
  condition: string;
  conditionType: 'ACUTE' | 'CHRONIC';
  startDate: string;
  endDate?: string;
  status: 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
  medications: Medication[];
  createdAt?: string;
}

export type PrescriptionInput = Pick<Prescription, 'condition' | 'conditionType' | 'startDate' | 'medications'> & { endDate?: string };

export interface DoseEvent {
  id: string;
  scheduledAt: string;
  prescriptionId: string;
  medId: string;
  medName: string;
  qty: number;
  strength?: string;
  form?: string;
  instructions?: string;
  status: DoseStatus;
  takenAt?: string;
  reasonCode?: ReasonCode;
  reasonNote?: string;
}

export interface AdherenceStats {
  patientId: string;
  days: number;
  overall: { taken: number; missed: number; adherencePct: number | null };
  byMedicine: { medId: string; medName: string; taken: number; missed: number; adherencePct: number | null }[];
  trend: { date: string; taken: number; missed: number; adherencePct: number | null }[];
  topReasons: { reasonCode: string; label: string; count: number; pct: number }[];
}

export interface PatientSummary {
  patientId: string;
  name: string;
  relation: Relation;
  adherencePct: number | null;
  taken: number;
  missed: number;
  missedLast24h: number;
  lastMissedAt?: string;
  topReason?: string;
}

export interface DispenseRecord {
  patientId: string;
  recordId: string;
  dispensedAt: string;
  prescriptionId: string;
  medId: string;
  medName?: string;
  qty: number;
  daysSupply: number;
  batchNo?: string;
  expiresOn?: string;
  refillDueOn: string;
  daysUntilRefill: number;
  isLatest?: boolean;
  refillDue?: boolean;
  patientName?: string;
}

export interface DispenseInput {
  prescriptionId: string; medId: string; qty: number; daysSupply: number; batchNo?: string; expiresOn?: string;
}

export interface FollowUp {
  patientId: string;
  followUpId: string;
  physicianId: string;
  adherencePct: number | null;
  notes: string;
  nextFollowUpDate?: string;
  status: string;
  createdAt: string;
  sk: string;
}

export type NotificationType = 'DOSE_REMINDER' | 'MISSED_DOSE' | 'LINK_INVITE' | 'FOLLOWUP_DUE';

export interface AppNotification {
  id: string;
  type: NotificationType;
  message: string;
  patientId?: string;
  doseId?: string;
  read: boolean;
  createdAt: string;
}

export interface HospitalOverviewData {
  org: Organization | null;
  patientCount: number;
  avgAdherence: number | null;
  physicians: { userId: string; name: string; patientCount: number; avgAdherence: number | null }[];
}
