import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from '@/auth/ProtectedRoute';
import { useAuth } from '@/auth/useAuth';
import { Loader } from '@/components/common/Loader';
import { AppShell } from '@/components/layout/AppShell';
import { ROLE_HOME } from '@/config/constants';

const LoginPage = lazy(() => import('@/pages/LoginPage'));
const SignupPage = lazy(() => import('@/pages/SignupPage'));
const ConsentPage = lazy(() => import('@/pages/ConsentPage'));
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'));
const PatientHome = lazy(() => import('@/pages/patient/PatientHome'));
const MyMedicines = lazy(() => import('@/pages/patient/MyMedicines'));
const MyHistory = lazy(() => import('@/pages/patient/MyHistory'));
const CareCircle = lazy(() => import('@/pages/patient/CareCircle'));
const CaregiverHome = lazy(() => import('@/pages/caregiver/CaregiverHome'));
const CaregiverPatientView = lazy(() => import('@/pages/caregiver/CaregiverPatientView'));
const PhysicianHome = lazy(() => import('@/pages/physician/PhysicianHome'));
const PatientDetail = lazy(() => import('@/pages/physician/PatientDetail'));
const NewPrescription = lazy(() => import('@/pages/physician/NewPrescription'));
const FollowUpPage = lazy(() => import('@/pages/physician/FollowUpPage'));
const PharmacistHome = lazy(() => import('@/pages/pharmacist/PharmacistHome'));
const DispenseForm = lazy(() => import('@/pages/pharmacist/DispenseForm'));
const DispenseHistory = lazy(() => import('@/pages/pharmacist/DispenseHistory'));
const HospitalOverview = lazy(() => import('@/pages/hospital/HospitalOverview'));
const NotificationsPage = lazy(() => import('@/pages/shared/NotificationsPage'));
const ProfilePage = lazy(() => import('@/pages/shared/ProfilePage'));

function RootRedirect() {
  const { role, loading } = useAuth();
  if (loading) return <Loader full />;
  return <Navigate to={role ? ROLE_HOME[role] : '/login'} replace />;
}

export function AppRoutes() {
  return (
    <Suspense fallback={<Loader full />}>
      <Routes>
        <Route path="/" element={<RootRedirect />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />

        <Route element={<ProtectedRoute skipConsent />}><Route path="/consent" element={<ConsentPage />} /></Route>

        <Route element={<ProtectedRoute />}>
          <Route element={<AppShell />}>
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="/profile" element={<ProfilePage />} />

            <Route element={<ProtectedRoute roles={['PATIENT']} />}>
              <Route path="/patient" element={<PatientHome />} />
              <Route path="/patient/medicines" element={<MyMedicines />} />
              <Route path="/patient/history" element={<MyHistory />} />
              <Route path="/patient/circle" element={<CareCircle />} />
            </Route>

            <Route element={<ProtectedRoute roles={['CAREGIVER']} />}>
              <Route path="/caregiver" element={<CaregiverHome />} />
              <Route path="/caregiver/patients/:patientId" element={<CaregiverPatientView />} />
            </Route>

            <Route element={<ProtectedRoute roles={['PHYSICIAN']} />}>
              <Route path="/physician" element={<PhysicianHome />} />
              <Route path="/physician/patients/:patientId" element={<PatientDetail />} />
              <Route path="/physician/patients/:patientId/prescribe" element={<NewPrescription />} />
              <Route path="/physician/patients/:patientId/followup" element={<FollowUpPage />} />
            </Route>

            <Route element={<ProtectedRoute roles={['PHARMACIST']} />}>
              <Route path="/pharmacist" element={<PharmacistHome />} />
              <Route path="/pharmacist/dispense" element={<DispenseForm />} />
              <Route path="/pharmacist/history" element={<DispenseHistory />} />
            </Route>

            <Route element={<ProtectedRoute roles={['HOSPITAL_ADMIN']} />}>
              <Route path="/hospital" element={<HospitalOverview />} />
            </Route>
          </Route>
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
