import { useState, type FormEvent } from 'react';
import { ArrowRight, KeyRound, Mail, ShieldCheck } from 'lucide-react';
import { Brand } from '@/components/Brand';
import { supabase } from '@/lib/supabase';

type AuthPageProps = {
  onSuccess: () => void;
  onBack: () => void;
};

export function AuthPage({ onSuccess, onBack }: AuthPageProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setMessage('');
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) {
      console.error('auth request failed', error);
      setMessage('تعذر تسجيل الدخول. تحقق من البريد وكلمة المرور أو تواصل مع المدير الأعلى.');
    } else {
      onSuccess();
    }
    setLoading(false);
  };

  return (
    <main className="auth-page">
      <div className="auth-aside"><div className="auth-aside-content"><span className="section-eyebrow">مساحة التحرير</span><h1>أصوات الطلاب<br /><em>تستحق مساحة.</em></h1><p>تسجيل الدخول مخصص للمحررين الذين دعاهم المدير الأعلى فقط. لا يمكن إنشاء حسابات تحريرية من هذه الصفحة.</p><div className="auth-aside-rule" /><span>الصورة والخبر — جامعة ديالى</span></div><div className="auth-aside-mark"><img src="/photo_2026-12-04_21-51-55.jpg" alt="" /></div></div>
      <div className="auth-card-wrap"><button className="auth-back" onClick={onBack}><ArrowRight size={16} /> العودة إلى الموقع</button><div className="auth-card"><Brand compact /><div className="auth-heading"><span className="section-eyebrow">دخول مصرح به</span><h2>دخول المحررين</h2><p>أدخل بيانات الحساب الذي أنشأه المدير الأعلى.</p></div><form onSubmit={submit} className="auth-form"><label><span>البريد الإلكتروني</span><div><Mail size={17} /><input type="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@example.com" dir="ltr" /></div></label><label><span>كلمة المرور</span><div><KeyRound size={17} /><input type="password" required minLength={6} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="كلمة المرور" /></div></label>{message && <div className="auth-message">{message}</div>}<button className="solid-button auth-submit" disabled={loading}>{loading ? 'جارٍ التحقق...' : 'دخول آمن'}<ArrowRight size={17} /></button></form><div className="auth-note"><ShieldCheck size={16} /><span>إنشاء الحسابات والدعوات يتم من لوحة المدير الأعلى فقط.</span></div></div></div>
    </main>
  );
}
