import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { listLinks } from '@/api/careLinks';
import { Card } from '@/components/common/Card';
import { ErrorNote, Loader } from '@/components/common/Loader';
import { CareCircleList } from '@/components/links/CareCircleList';
import { InviteForm } from '@/components/links/InviteForm';

export default function CareCircle() {
  const { t } = useTranslation();
  const q = useQuery({ queryKey: ['links', 'patient'], queryFn: () => listLinks('patient') });
  return (
    <div className="space-y-6">
      <div><h1 className="text-2xl font-semibold text-slate-900">{t('circle.title')}</h1><p className="mt-1 text-sm text-slate-500">{t('circle.subtitle')}</p></div>
      <Card title={t('circle.invite')}><InviteForm /></Card>
      <Card padded={false}><div className="px-5">{q.isLoading ? <Loader /> : q.error ? <ErrorNote error={q.error} /> : <CareCircleList links={q.data ?? []} />}</div></Card>
    </div>
  );
}
