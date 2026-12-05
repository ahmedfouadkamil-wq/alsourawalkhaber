import { ArrowRight, LockKeyhole } from 'lucide-react';
import type { Profile } from '@/lib/types';

type AccessDeniedPageProps = {
  profile: Profile | null;
  onBack: () => void;
  onSignOut: () => void;
};

export function AccessDeniedPage({ profile, onBack, onSignOut }: AccessDeniedPageProps) {
  return (
    <main className="access-denied-page">
      <div className="access-denied-card">
        <div className="access-denied-icon"><LockKeyhole size={24} /></div>
        <span className="section-eyebrow">مساحة محمية</span>
        <h1>لا تملك صلاحية التحرير</h1>
        <p>{profile?.status === 'suspended' ? 'تم تعليق هذا الحساب. تواصل مع المدير الأعلى لمراجعة الوصول.' : 'الدخول إلى لوحة التحرير متاح للمحررين والمدير الأعلى فقط.'}</p>
        <div className="access-denied-actions"><button className="solid-button" onClick={onBack}><ArrowRight size={16} /> العودة إلى الموقع</button><button className="outline-button" onClick={onSignOut}>تسجيل الخروج</button></div>
      </div>
    </main>
  );
}
