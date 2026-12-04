import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { ArrowLeft, CheckCircle2, Clock3, Mail, Search, Sparkles } from 'lucide-react';
import { ArticleCard } from '@/components/ArticleCard';
import { SectionHeading } from '@/components/SectionHeading';
import { demoArticles } from '@/lib/demoData';
import { supabase } from '@/lib/supabase';
import { formatArabicDate } from '@/lib/format';
import type { Article } from '@/lib/types';

type HomePageProps = {
  category: string;
  searchQuery: string;
  onOpenArticle: (article: Article) => void;
  onNavigate: (href: string) => void;
};

const categorySections = [
  { name: 'أخبار الجامعة', kicker: 'في قلب الحرم', description: 'أخبار وتجارب وأصوات من جامعة ديالى.' },
  { name: 'تقنيات الإعلام الرقمي', kicker: 'أدوات جديدة', description: 'حين تلتقي الفكرة بالتقنية في غرفة الأخبار.' },
  { name: 'الصورة الفوتوغرافية', kicker: 'ما تقوله الصورة', description: 'مشاهد بصرية تروي ما لا يقوله النص وحده.' },
];

export function HomePage({ category, searchQuery, onOpenArticle, onNavigate }: HomePageProps) {
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [email, setEmail] = useState('');
  const [newsletterMessage, setNewsletterMessage] = useState('');
  const [newsletterLoading, setNewsletterLoading] = useState(false);

  useEffect(() => {
    let active = true;
    const loadArticles = async () => {
      setLoading(true);
      setLoadError(false);
      const { data, error } = await supabase.from('articles').select('*').eq('is_published', true).order('published_at', { ascending: false });
      if (!active) return;
      if (error) {
        console.error('articles load failed', error);
        setArticles(demoArticles);
        setLoadError(true);
      } else {
        setArticles((data as Article[]) || []);
      }
      setLoading(false);
    };
    void loadArticles();
    return () => {
      active = false;
    };
  }, []);

  const filteredArticles = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLocaleLowerCase('ar');
    return articles.filter((article) => {
      const matchesCategory = category ? article.category === category : true;
      const matchesQuery = normalizedQuery
        ? `${article.title} ${article.excerpt} ${article.author_name}`.toLocaleLowerCase('ar').includes(normalizedQuery)
        : true;
      return matchesCategory && matchesQuery;
    });
  }, [articles, category, searchQuery]);

  const featured = filteredArticles.find((article) => article.is_featured) || filteredArticles[0];
  const latest = filteredArticles.filter((article) => article.id !== featured?.id).slice(0, 6);
  const mostRead = filteredArticles.slice(0, 4);
  const isFiltered = Boolean(category || searchQuery);

  const subscribe = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!email.trim()) return;
    setNewsletterLoading(true);
    setNewsletterMessage('');
    const { error } = await supabase.from('newsletter_subscribers').insert({ email: email.trim().toLowerCase() });
    if (error) {
      if (error.code === '23505') {
        setNewsletterMessage('هذا البريد مسجل بالفعل ضمن قائمة النشرة.');
      } else {
        console.error('newsletter subscribe failed', error);
        setNewsletterMessage('تعذر إتمام الاشتراك الآن. حاول مرة أخرى.');
      }
    } else {
      setNewsletterMessage('تم الاشتراك بنجاح. سنرسل لك أهم القصص بهدوء ووضوح.');
      setEmail('');
    }
    setNewsletterLoading(false);
  };

  if (loading) {
    return <main className="page-main"><div className="loading-state"><span className="loading-spinner" /> يجري تجهيز غرفة الأخبار...</div></main>;
  }

  return (
    <main className="page-main">
      {loadError && <div className="container data-notice">نعرض المحتوى التجريبي حاليًا. سيظهر المحتوى المحفوظ بمجرد عودة الاتصال.</div>}
      <section className="ticker-wrap">
        <div className="container ticker">
          <span className="ticker-label"><Sparkles size={14} /> عاجل</span>
          <div className="ticker-track">
            <span>{(articles.find((article) => article.is_breaking) || featured)?.title || 'مساحة مفتوحة للخبر الأول'}</span>
            <span className="ticker-dot" />
            <span>محتوى تجريبي لتعريفك بهوية المنصة وصوتها التحريري</span>
          </div>
          <button onClick={() => onNavigate('/?category=أخبار الجامعة')} aria-label="كل أخبار الجامعة"><ArrowLeft size={17} /></button>
        </div>
      </section>

      {isFiltered ? (
        <section className="container results-section">
          <div className="results-topline">
            <div>
              <span className="section-eyebrow">نتائج التحرير</span>
              <h1>{searchQuery ? `نتائج البحث عن «${searchQuery}»` : category}</h1>
            </div>
            <span className="result-count">{filteredArticles.length} مواد</span>
          </div>
          {filteredArticles.length ? (
            <div className="article-grid article-grid-three">{filteredArticles.map((article) => <ArticleCard key={article.id} article={article} onOpen={onOpenArticle} />)}</div>
          ) : (
            <div className="empty-state"><Search size={28} /><strong>لا توجد مواد مطابقة بعد</strong><span>جرّب كلمة أخرى أو عد إلى الصفحة الرئيسية لاستكشاف القصص.</span><button className="solid-button" onClick={() => onNavigate('/')}>العودة إلى الرئيسية</button></div>
          )}
        </section>
      ) : (
        <>
          <section className="container hero-section">
            <div className="hero-intro">
              <span className="section-eyebrow">الصورة والخبر</span>
              <h1>نرى التفاصيل.<br /><em>نحكي القصة.</em></h1>
              <p>منصة طلابية مستقلة تحتفي بأقلام ومواهب طلبة الإعلام الرقمي في جامعة ديالى.</p>
              <div className="hero-rule" />
              <span className="hero-note">عدد اليوم <strong>٠١</strong> <span>ـ</span> ديسمبر ٢٠٢٦</span>
            </div>
            {featured && (
              <article className="featured-story">
                <button className="featured-image-button" onClick={() => onOpenArticle(featured)}>
                  <img src={featured.image_url} alt={featured.image_caption || featured.title} />
                  <span className="image-overlay-label">قصة اليوم</span>
                </button>
                <div className="featured-copy">
                  <div className="article-card-meta"><span>{featured.category}</span><time><Clock3 size={13} /> {featured.reading_time} دقائق</time></div>
                  <button onClick={() => onOpenArticle(featured)}><h2>{featured.title}</h2></button>
                  <p>{featured.excerpt}</p>
                  <div className="story-byline"><span>{featured.author_name}</span><span>{formatArabicDate(featured.published_at)}</span></div>
                </div>
              </article>
            )}
            <div className="hero-side-column">
              {articles.filter((article) => article.id !== featured?.id).slice(0, 2).map((article, index) => (
                <button key={article.id} className={`side-story side-story-${index + 1}`} onClick={() => onOpenArticle(article)}>
                  <span className="side-story-number">٠{index + 2}</span>
                  <span className="side-story-copy"><small>{article.category}</small><strong>{article.title}</strong><span>{article.author_name}</span></span>
                  <img src={article.image_url} alt="" />
                </button>
              ))}
              <div className="side-quote"><span>“</span><p>الصحافة الجيدة لا ترفع صوتها، بل تجعل الحقيقة أوضح.</p><small>— مبدأ تحريري</small></div>
            </div>
          </section>

          <section className="container content-section latest-section">
            <SectionHeading eyebrow="آخر ما نشرنا" title="الأحدث من غرفة التحرير" action="كل المواد" onAction={() => onNavigate('/?category=أخبار الجامعة')} />
            <div className="article-grid article-grid-three">{latest.slice(0, 3).map((article) => <ArticleCard key={article.id} article={article} onOpen={onOpenArticle} />)}</div>
          </section>

          <section className="dark-band">
            <div className="container dark-band-inner">
              <div className="dark-band-heading"><span className="section-eyebrow">خريطة التغطية</span><h2>ثلاث نوافذ<br /><em>على المشهد</em></h2></div>
              <div className="coverage-list">
                {categorySections.map((section) => {
                  const article = articles.find((item) => item.category === section.name);
                  return (
                    <button key={section.name} className="coverage-item" onClick={() => article ? onOpenArticle(article) : onNavigate(`/?category=${section.name}`)}>
                      <div className="coverage-number">0{categorySections.indexOf(section) + 1}</div>
                      <div><span>{section.kicker}</span><strong>{section.name}</strong><p>{article?.excerpt || section.description}</p></div>
                      <ArrowLeft size={19} />
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          <section className="container content-section split-section">
            <div className="split-main">
              <SectionHeading eyebrow="مختارات بصرية" title="حين تتحدث الصورة" action="معرض الصور" onAction={() => onNavigate('/?category=الصورة الفوتوغرافية')} />
              <div className="visual-feature">
                {articles[3] && <img src={articles[3].image_url} alt={articles[3].image_caption || articles[3].title} />}
                <div><span className="section-eyebrow">مقال بصري</span><h3>{articles[3]?.title || 'مساحات من الضوء والظل'}</h3><button className="text-action" onClick={() => articles[3] && onOpenArticle(articles[3])}>اقرأ القصة <ArrowLeft size={16} /></button></div>
              </div>
            </div>
            <aside className="most-read"><SectionHeading eyebrow="على قائمة القراءة" title="الأكثر قراءة" />{mostRead.map((article) => <ArticleCard key={article.id} article={article} onOpen={onOpenArticle} variant="minimal" />)}</aside>
          </section>

          <section className="newsletter-section" id="about">
            <div className="container newsletter-inner">
              <div><span className="section-eyebrow">رسالة أسبوعية</span><h2>قصة تستحق<br /><em>أن تصل إليك.</em></h2></div>
              <div className="newsletter-copy"><p>اشترك في نشرتنا الخفيفة. ملخص أسبوعي من جامعة ديالى، وقراءات في الصورة والصوت وتقنيات الإعلام الرقمي.</p><form onSubmit={subscribe} className="newsletter-form"><div><Mail size={18} /><input type="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="بريدك الإلكتروني" aria-label="بريدك الإلكتروني" /></div><button disabled={newsletterLoading}>{newsletterLoading ? 'جارٍ...' : 'اشترك الآن'} <ArrowLeft size={16} /></button></form>{newsletterMessage && <span className="newsletter-message"><CheckCircle2 size={15} /> {newsletterMessage}</span>}</div>
            </div>
          </section>
        </>
      )}
    </main>
  );
}
