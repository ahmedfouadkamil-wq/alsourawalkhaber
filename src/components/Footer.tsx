import { ArrowUpLeft, Facebook, Instagram, Mail, Youtube } from 'lucide-react';
import { Brand } from '@/components/Brand';

type FooterProps = {
  onNavigate: (href: string) => void;
};

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="site-footer">
      <div className="footer-grid container">
        <div className="footer-brand-column">
          <Brand />
          <p>منصة طلابية مستقلة تحتفي بأقلام ومواهب طلبة الإعلام الرقمي في جامعة ديالى.</p>
          <div className="social-links" aria-label="حسابات التواصل الاجتماعي">
            <a href="https://www.facebook.com" target="_blank" rel="noreferrer" aria-label="فيسبوك"><Facebook size={17} /></a>
            <a href="https://www.instagram.com" target="_blank" rel="noreferrer" aria-label="إنستغرام"><Instagram size={17} /></a>
            <a href="https://www.youtube.com" target="_blank" rel="noreferrer" aria-label="يوتيوب"><Youtube size={17} /></a>
            <a href="mailto:hello@image-news.example" aria-label="البريد الإلكتروني"><Mail size={17} /></a>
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
            <p dir="ltr">hello@image-news.example</p>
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
