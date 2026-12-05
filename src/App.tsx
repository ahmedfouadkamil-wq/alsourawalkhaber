import { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { Footer } from '@/components/Footer';
import { Header } from '@/components/Header';
import { supabase } from '@/lib/supabase';
import type { Article, Profile, SiteSettings } from '@/lib/types';
import { AccessDeniedPage } from '@/pages/AccessDeniedPage';
import { AdminPage } from '@/pages/AdminPage';
import { ArticlePage } from '@/pages/ArticlePage';
import { AuthPage } from '@/pages/AuthPage';
import { HomePage } from '@/pages/HomePage';

function App() {
  const [locationKey, setLocationKey] = useState(`${window.location.pathname}${window.location.search}${window.location.hash}`);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [selectedArticle, setSelectedArticle] = useState<Article>();

  useEffect(() => {
    let active = true;
    const loadProfile = async (currentSession: Session | null) => {
      if (!currentSession) {
        setProfile(null);
        return;
      }
      const { data, error } = await supabase.from('profiles').select('*').eq('id', currentSession.user.id).maybeSingle();
      if (!active) return;
      if (error) console.error('profile load failed', error);
      setProfile((data as Profile) || null);
    };
    void supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSession(data.session);
      setAuthLoading(false);
      void loadProfile(data.session);
    });
    const { data: authListener } = supabase.auth.onAuthStateChange((_event, currentSession) => {
      setSession(currentSession);
      setAuthLoading(false);
      void loadProfile(currentSession);
    });
    return () => {
      active = false;
      authListener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    let active = true;
    void supabase.from('site_settings').select('*').eq('id', true).maybeSingle().then(({ data, error }) => {
      if (!active) return;
      if (error) console.error('site settings load failed', error);
      setSettings((data as SiteSettings) || null);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const url = new URL(window.location.href);
    document.title = url.pathname.startsWith('/article/') ? 'قصة | الصورة والخبر' : url.pathname === '/admin' ? 'لوحة التحرير | الصورة والخبر' : 'الصورة والخبر | THE IMAGE & THE NEWS';
  }, [locationKey]);

  const navigate = (href: string) => {
    window.history.pushState({}, '', href);
    setLocationKey(`${window.location.pathname}${window.location.search}${window.location.hash}`);
    if (href.includes('#')) {
      window.setTimeout(() => document.getElementById(href.split('#')[1])?.scrollIntoView({ behavior: 'smooth' }), 50);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const openArticle = (article: Article) => {
    setSelectedArticle(article);
    navigate(`/article/${encodeURIComponent(article.slug)}`);
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setProfile(null);
    navigate('/');
  };

  if (authLoading) return <div className="app-loading"><span className="loading-spinner" /> الصورة والخبر</div>;

  const url = new URL(window.location.href);
  const path = url.pathname;
  const isAuthRoute = path === '/login';
  const isAdminRoute = path === '/admin';
  const canEdit = profile !== null && (profile.role === 'editor' || profile.role === 'super_admin') && profile.status === 'active';

  if (isAuthRoute) return session
    ? <AccessDeniedPage profile={profile} onBack={() => navigate('/')} onSignOut={signOut} />
    : <AuthPage onSuccess={() => navigate('/admin')} onBack={() => navigate('/')} />;

  if (isAdminRoute) {
    if (!session) return <AuthPage onSuccess={() => navigate('/admin')} onBack={() => navigate('/')} />;
    if (!profile) return <div className="app-loading"><span className="loading-spinner" /> جارٍ التحقق من الصلاحيات...</div>;
    return canEdit
      ? <AdminPage session={session} profile={profile} onSignOut={signOut} onNavigate={navigate} />
      : <AccessDeniedPage profile={profile} onBack={() => navigate('/')} onSignOut={signOut} />;
  }

  if (path.startsWith('/article/')) {
    const slug = decodeURIComponent(path.replace('/article/', ''));
    const article = selectedArticle?.slug === slug ? selectedArticle : undefined;
    return <><Header onNavigate={navigate} session={session} onSignOut={signOut} searchQuery="" /><ArticlePage slug={slug} initialArticle={article} onOpenArticle={openArticle} onNavigate={navigate} /><Footer onNavigate={navigate} settings={settings} /></>;
  }

  return <><Header onNavigate={navigate} session={session} onSignOut={signOut} searchQuery={url.searchParams.get('q') || ''} /><HomePage category={url.searchParams.get('category') || ''} searchQuery={url.searchParams.get('q') || ''} onOpenArticle={openArticle} onNavigate={navigate} /><Footer onNavigate={navigate} settings={settings} /></>;
}

export default App;
