import { useState, type FormEvent } from 'react';
import { ArrowRight, KeyRound, Mail, ShieldCheck } from 'lucide-react';
import { Brand } from '@/components/Brand';
import { supabase } from '@/lib/supabase';

type AuthPageProps = {
  onSuccess: () => void;
  onBack: () => void;
};

export function AuthPage({ onSuccess, onBack }: AuthPageProps) {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setMessage('');
    const result = mode === 'login'
      ? await supabase.auth.signInWithPassword({ email, password })
      : await supabase.auth.signUp({ email, password });
    if (result.error) {
      console.error('auth request failed', result.error);
      setMessage(mode === 'login' ? 'تعذر تسجيل الدخول. تحقق من البريد وكلمة المرور.' : 'تعذر إنشاء الحساب الآن. تحقق من البيانات وحاول مرة أخرى.');
    } else if (mode === 'signup' && !result.data.session) {
      setMessage('تم إنشاء الحساب. إذا طُلب منك تأكيد البريد، افتح الرسالة ثم عد لتسجيل الدخول.');
      setMode('login');
    } else {
      onSuccess();
    }
    setLoading(false);
  };

  return (
    <main className="auth-page">
      <div className="auth-aside"><div className="auth-aside-content"><span className="section-eyebrow">مساحة التحرير</span><h1>أصوات الطلاب<br /><em>تستحق مساحة.</em></h1><p>لوحة خاصة لإدارة القصص، الصور، والنشرة البريدية. لا تظهر أدوات التحرير للزوار.</p><div className="auth-aside-rule" /><span>الصورة والخبر — جامعة ديالى</span></div><div className="auth-aside-mark"><img src="/photo_2026-12-04_21-51-55.jpg" alt="" /></div></div>
      <div className="auth-card-wrap"><button className="auth-back" onClick={onBack}><ArrowRight size={16} /> العودة إلى الموقع</button><div className="auth-card"><Brand compact /><div className="auth-heading"><span className="section-eyebrow">{mode === 'login' ? 'مرحبًا بعودتك' : 'ابدأ مساحة التحرير'}</span><h2>{mode === 'login' ? 'دخول المحررين' : 'إنشاء حساب محرر'}</h2><p>{mode === 'login' ? 'سجّل الدخول للوصول إلى لوحة التحكم.' : 'الحسابات المسجلة يمكنها إدارة محتوى المنصة.'}</p></div><form onSubmit={submit} className="auth-form"><label><span>البريد الإلكتروني</span><div><Mail size={17} /><input type="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@example.com" dir="ltr" /></div></label><label><span>كلمة المرور</span><div><KeyRound size={17} /><input type="password" required minLength={6} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="ستة أحرف على الأقل" /></div></label>{message && <div className="auth-message">{message}</div>}<button className="solid-button auth-submit" disabled={loading}>{loading ? 'جارٍ التحقق...' : mode === 'login' ? 'دخول آمن' : 'إنشاء الحساب'}<ArrowRight size={17} /></button></form><button className="auth-switch" onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setMessage(''); }}>{mode === 'login' ? 'ليس لديك حساب؟ أنشئ حساب محرر' : 'لديك حساب؟ سجّل الدخول'}</button><div className="auth-note"><ShieldCheck size={16} /><span>هذه المساحة محمية بتسجيل الدخول. لا تستخدم كلمة مرورك في أي مكان آخر.</span></div></div></div>
    </main>
  );
}
