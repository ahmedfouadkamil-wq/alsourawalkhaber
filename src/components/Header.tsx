import { useState, type FormEvent } from 'react';
import { ArrowLeft, LayoutDashboard, LogIn, LogOut, Menu, Search, X } from 'lucide-react';
import type { Session } from '@supabase/supabase-js';
import { Brand } from '@/components/Brand';

const navItems = [
  { label: 'الرئيسية', href: '/' },
  { label: 'أخبار الجامعة', href: '/?category=أخبار الجامعة' },
  { label: 'العراق', href: '/?category=العراق' },
  { label: 'العالم', href: '/?category=العالم' },
  { label: 'تقنيات الإعلام الرقمي', href: '/?category=تقنيات الإعلام الرقمي' },
  { label: 'تقارير وتحقيقات', href: '/?category=تقارير وتحقيقات' },
  { label: 'حوارات', href: '/?category=حوارات' },
  { label: 'مقالات ورأي', href: '/?category=مقالات ورأي' },
  { label: 'الصورة الفوتوغرافية', href: '/?category=الصورة الفوتوغرافية' },
  { label: 'من نحن', href: '/#about' },
];

type HeaderProps = {
  onNavigate: (href: string) => void;
  session: Session | null;
  onSignOut: () => void;
  searchQuery: string;
};

export function Header({ onNavigate, session, onSignOut, searchQuery }: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchValue, setSearchValue] = useState(searchQuery);

  const submitSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = searchValue.trim();
    onNavigate(value ? `/?q=${encodeURIComponent(value)}` : '/');
    setMenuOpen(false);
  };

  const go = (href: string) => {
    onNavigate(href);
    setMenuOpen(false);
  };

  return (
    <header className="site-header">
      <div className="header-topline">
        <div className="header-container header-topline-inner">
          <span>من ديالى إلى العالم</span>
          <div className="header-meta">
            <span>منصة طلابية مستقلة</span>
            <span className="meta-separator" />
            <span>الجمعة، ٤ ديسمبر ٢٠٢٦</span>
          </div>
        </div>
      </div>
      <div className="header-main header-container">
        <button className="mobile-menu-button" onClick={() => setMenuOpen((open) => !open)} aria-label="فتح القائمة">
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
        <button className="brand-button" onClick={() => go('/')}>
          <Brand />
        </button>
        <div className="header-actions">
          <form className="header-search" onSubmit={submitSearch}>
            <Search size={17} />
            <input value={searchValue} onChange={(event) => setSearchValue(event.target.value)} placeholder="ابحث في القصص" aria-label="ابحث في القصص" />
          </form>
          {session ? (
            <>
              <button className="header-action-button dashboard-link" onClick={() => go('/admin')}>
                <LayoutDashboard size={16} />
                <span>لوحة التحرير</span>
              </button>
              <button className="icon-button" onClick={onSignOut} aria-label="تسجيل الخروج" title="تسجيل الخروج">
                <LogOut size={17} />
              </button>
            </>
          ) : (
            <button className="header-action-button" onClick={() => go('/login')}>
              <LogIn size={16} />
              <span>دخول التحرير</span>
            </button>
          )}
        </div>
      </div>
      <div className={`nav-shell${menuOpen ? ' nav-shell-open' : ''}`}>
        <nav className="header-container main-nav" aria-label="التنقل الرئيسي">
          {navItems.map((item) => (
            <button key={item.label} onClick={() => go(item.href)} className="nav-link">
              {item.label}
            </button>
          ))}
          <button className="nav-arrow" onClick={() => go('/?category=أخبار الجامعة')} aria-label="استكشف الأخبار">
            <ArrowLeft size={16} />
          </button>
        </nav>
      </div>
    </header>
  );
}
