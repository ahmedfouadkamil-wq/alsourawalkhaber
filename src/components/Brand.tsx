import { PenLine } from 'lucide-react';

type BrandProps = {
  compact?: boolean;
};

export function Brand({ compact = false }: BrandProps) {
  return (
    <div className={`brand-lockup${compact ? ' brand-lockup-compact' : ''}`} aria-label="الصورة والخبر">
      <div className="brand-mark-frame">
        <img src="/photo_2026-12-04_21-51-55.jpg" alt="رمز الصورة والخبر الرسمي" className="brand-mark" />
      </div>
      <div className="brand-copy">
        <strong>الصورة والخبر</strong>
        {!compact && <span><PenLine size={12} /> THE IMAGE &amp; THE NEWS</span>}
      </div>
    </div>
  );
}
