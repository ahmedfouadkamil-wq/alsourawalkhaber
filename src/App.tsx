import { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { Footer } from '@/components/Footer';
import { Header } from '@/components/Header';
import { supabase } from '@/lib/supabase';
import type { Article } from '@/lib/types';
import { AdminPage } from '@/pages/AdminPage';
import { ArticlePage } from '@/pages/ArticlePage';
import { AuthPage } from '@/pages/AuthPage';
import { HomePage } from '@/pages/HomePage';

function App() {
  const [locationKey, setLocationKey] = useState(`${window.location.pathname}${window.location.search}${window.location.hash}`);
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [selectedArticle, setSelectedArticle] = useState<Article>();

  useEffect(() => {
    let active = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (active) {
        setSession(data.session);
        setAuthLoading(false);
      }
    });
    const { data: authListener } = supabase.auth.onAuthStateChange((_event, currentSession) => {
      setSession(currentSession);
      setAuthLoading(false);
    });
    return () => {
      active = false;
      authListener.subscription.unsubscribe();
    };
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
    navigate('/');
  };

  if (authLoading) return <div className="app-loading"><span className="loading-spinner" /> الصورة والخبر</div>;

  const url = new URL(window.location.href);
  const path = url.pathname;
  const isAuthRoute = path === '/login';
  const isAdminRoute = path === '/admin';

  if (isAuthRoute) return <AuthPage onSuccess={() => navigate('/admin')} onBack={() => navigate('/')} />;
  if (isAdminRoute) return session ? <AdminPage session={session} onSignOut={signOut} onNavigate={navigate} /> : <AuthPage onSuccess={() => navigate('/admin')} onBack={() => navigate('/')} />;

  if (path.startsWith('/article/')) {
    const slug = decodeURIComponent(path.replace('/article/', ''));
    const article = selectedArticle?.slug === slug ? selectedArticle : undefined;
    return <><Header onNavigate={navigate} session={session} onSignOut={signOut} searchQuery="" /><ArticlePage slug={slug} initialArticle={article} onOpenArticle={openArticle} onNavigate={navigate} /><Footer onNavigate={navigate} /></>;
  }

  return <><Header onNavigate={navigate} session={session} onSignOut={signOut} searchQuery={url.searchParams.get('q') || ''} /><HomePage category={url.searchParams.get('category') || ''} searchQuery={url.searchParams.get('q') || ''} onOpenArticle={openArticle} onNavigate={navigate} /><Footer onNavigate={navigate} /></>;
}

export default App;
