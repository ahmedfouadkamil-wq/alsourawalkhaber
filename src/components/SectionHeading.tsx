import { ArrowLeft } from 'lucide-react';

type SectionHeadingProps = {
  eyebrow: string;
  title: string;
  action?: string;
  onAction?: () => void;
};

export function SectionHeading({ eyebrow, title, action, onAction }: SectionHeadingProps) {
  return (
    <div className="section-heading">
      <div>
        <span className="section-eyebrow">{eyebrow}</span>
        <h2>{title}</h2>
      </div>
      {action && onAction && (
        <button className="text-action" onClick={onAction}>{action}<ArrowLeft size={16} /></button>
      )}
    </div>
  );
}
