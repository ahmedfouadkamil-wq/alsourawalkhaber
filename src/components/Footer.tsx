import { ArrowUpLeft, Facebook, Instagram, Mail, Youtube } from 'lucide-react';
import { Brand } from '@/components/Brand';
import type { SiteSettings } from '@/lib/types';

type FooterProps = {
  onNavigate: (href: string) => void;
  settings?: SiteSettings | null;
};

export function Footer({ onNavigate, settings }: FooterProps) {
  const instagram = settings?.instagram_url?.trim() || 'https://www.instagram.com';
  const facebook = settings?.facebook_url?.trim() || 'https://www.facebook.com';
  const email = settings?.contact_email?.trim() || 'hello@image-news.example';

  return (
    <footer className="site-footer">
      <div className="footer-grid container">
        <div className="footer-brand-column">
          <Brand />
          <p>منصة طلابية مستقلة تحتفي بأقلام ومواهب طلبة الإعلام الرقمي في جامعة ديالى.</p>
          <div className="social-links" aria-label="حسابات التواصل الاجتماعي">
            <a href={facebook} target="_blank" rel="noreferrer" aria-label="فيسبوك"><Facebook size={17} /></a>
            <a href={instagram} target="_blank" rel="noreferrer" aria-label="إنستغرام"><Instagram size={17} /></a>
            <a href="https://www.youtube.com" target="_blank" rel="noreferrer" aria-label="يوتيوب"><Youtube size={17} /></a>
            <a href={`mailto:${email}`} aria-label="البريد الإلكتروني"><Mail size={17} /></a>
          </div>
        </div>
        <div>
          <span className="footer-label">استكشف</span>
          <div className="footer-links">
            <button onClick={() => onNavigate('/?category=أخبار الجامعة')}>أخبار الجامعة</button>
            <button onClick={() => onNavigate('/?category=تقارير وتحقيقات')}>تقارير وتحقيقات</button>
            <button onClick={() => onNavigate('/?category=الصورة الفوتوغرافية')}>الصورة الفوتوغرافية</button>
            <button onClick={() => onNavigate('/#about')}>من نحن</button>
          </div>
        </div>
        <div>
          <span className="footer-label">لنتواصل</span>
          <div className="footer-contact">
            <p>جامعة ديالى — قسم الإعلام الرقمي</p>
            <p dir="ltr">{email}</p>
            <p>ديالى، العراق</p>
          </div>
        </div>
        <div className="footer-note">
          <span className="footer-label">مبدأنا التحريري</span>
          <p>نصغي أولًا، نتحقق دائمًا، ونترك للصورة أن تكمل الخبر.</p>
          <button className="footer-back-top" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>العودة إلى الأعلى <ArrowUpLeft size={15} /></button>
        </div>
      </div>
      <div className="footer-bottom container">
        <span>© ٢٠٢٦ الصورة والخبر. محتوى تجريبي للتعريف بالمنصة.</span>
        <span>صُنع بأصوات طلبة الإعلام الرقمي</span>
      </div>
    </footer>
  );
}
