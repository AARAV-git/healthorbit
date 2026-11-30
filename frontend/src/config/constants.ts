import type { Role } from '@/types';

/** Keep identical to backend/src/common/constants.py */
export const ROLES: Role[] = ['PATIENT', 'CAREGIVER', 'PHYSICIAN', 'PHARMACIST', 'HOSPITAL_ADMIN'];
export const SELF_SIGNUP_ROLES: Role[] = ['PATIENT', 'CAREGIVER'];

export const ROLE_HOME: Record<Role, string> = {
  PATIENT: '/patient',
  CAREGIVER: '/caregiver',
  PHYSICIAN: '/physician',
  PHARMACIST: '/pharmacist',
  HOSPITAL_ADMIN: '/hospital',
};

export const REASON_CODES = ['FORGOT', 'SIDE_EFFECTS', 'RAN_OUT', 'COST', 'FELT_BETTER', 'UNWELL', 'OTHER'] as const;
export type ReasonCode = (typeof REASON_CODES)[number];

export const RELATIONS = ['FAMILY', 'CAREGIVER', 'PHYSICIAN', 'PHARMACIST'] as const;
export type Relation = (typeof RELATIONS)[number];

export const GRACE_MINUTES = 30;
export const SCHEDULE_TYPES = ['FIXED', 'VARIABLE', 'TAPERING', 'PRN'] as const;
export const MED_FORMS = ['tablet', 'capsule', 'syrup', 'injection', 'drops', 'inhaler', 'ointment', 'other'] as const;
export const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी' },
  { code: 'mr', label: 'मराठी' },
] as const;
export const POLL_MS = { doses: 60_000, notifications: 45_000, patients: 60_000 };
