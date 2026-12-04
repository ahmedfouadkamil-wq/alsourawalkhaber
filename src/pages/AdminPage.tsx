import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import { BarChart3, BookOpen, Check, FilePlus2, LogOut, Mail, Pencil, Plus, Save, Trash2, Upload, Users, X } from 'lucide-react';
import type { Session } from '@supabase/supabase-js';
import { Brand } from '@/components/Brand';
import { formatArabicDate, makeSlug } from '@/lib/format';
import { supabase } from '@/lib/supabase';
import type { Article, ArticleInput, Author, NewsletterSubscriber } from '@/lib/types';

type AdminPageProps = {
  session: Session;
  onSignOut: () => void;
  onNavigate: (href: string) => void;
};

type AdminTab = 'articles' | 'authors' | 'subscribers';

const categories = ['أخبار الجامعة', 'العراق', 'العالم', 'تقنيات الإعلام الرقمي', 'تقارير وتحقيقات', 'حوارات', 'مقالات ورأي', 'الصورة الفوتوغرافية', 'مشاريع طلابية'];

const emptyArticle = (): ArticleInput => ({
  slug: '', title: '', excerpt: '', content: '', category: categories[0], author_name: 'فريق الصورة والخبر', author_bio: '', image_url: '', image_caption: '', source: 'مادة تحريرية تجريبية — لا تمثل خبرًا موثقًا', reading_time: 5, published_at: new Date().toISOString(), is_published: false, is_featured: false, is_breaking: false, is_demo: true,
});

export function AdminPage({ session, onSignOut, onNavigate }: AdminPageProps) {
  const [tab, setTab] = useState<AdminTab>('articles');
  const [articles, setArticles] = useState<Article[]>([]);
  const [authors, setAuthors] = useState<Author[]>([]);
  const [subscribers, setSubscribers] = useState<NewsletterSubscriber[]>([]);
  const [form, setForm] = useState<ArticleInput>(emptyArticle());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [authorForm, setAuthorForm] = useState({ name: '', role: 'كاتب', bio: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const loadAdminData = async () => {
    setLoading(true);
    const [articleResult, authorResult, subscriberResult] = await Promise.all([
      supabase.from('articles').select('*').order('created_at', { ascending: false }),
      supabase.from('authors').select('*').order('created_at', { ascending: false }),
      supabase.from('newsletter_subscribers').select('*').order('created_at', { ascending: false }),
    ]);
    if (articleResult.error || authorResult.error || subscriberResult.error) {
      console.error('admin data load failed', articleResult.error || authorResult.error || subscriberResult.error);
      setError('تعذر تحميل بعض بيانات لوحة التحرير. حاول تحديث الصفحة.');
    } else {
      setArticles((articleResult.data as Article[]) || []);
      setAuthors((authorResult.data as Author[]) || []);
      setSubscribers((subscriberResult.data as NewsletterSubscriber[]) || []);
      setError('');
    }
    setLoading(false);
  };

  useEffect(() => {
    void loadAdminData();
  }, []);

  const publishedCount = useMemo(() => articles.filter((article) => article.is_published).length, [articles]);
  const featuredCount = useMemo(() => articles.filter((article) => article.is_featured).length, [articles]);
  const breakingCount = useMemo(() => articles.filter((article) => article.is_breaking).length, [articles]);

  const updateForm = <K extends keyof ArticleInput>(key: K, value: ArticleInput[K]) => setForm((current) => ({ ...current, [key]: value }));

  const startNew = () => {
    setEditingId(null);
    setForm(emptyArticle());
    setShowForm(true);
    setNotice('');
  };

  const startEdit = (article: Article) => {
    const editable: ArticleInput = {
      slug: article.slug,
      title: article.title,
      excerpt: article.excerpt,
      content: article.content,
      category: article.category,
      author_name: article.author_name,
      author_bio: article.author_bio,
      image_url: article.image_url,
      image_caption: article.image_caption,
      source: article.source,
      reading_time: article.reading_time,
      published_at: article.published_at,
      is_published: article.is_published,
      is_featured: article.is_featured,
      is_breaking: article.is_breaking,
      is_demo: article.is_demo,
    };
    setEditingId(article.id);
    setForm(editable);
    setShowForm(true);
    setNotice('');
  };

  const saveArticle = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!form.title.trim() || !form.content.trim() || !form.image_url.trim()) {
      setError('أضف العنوان والنص والصورة قبل الحفظ.');
      return;
    }
    setSaving(true);
    setError('');
    const payload = { ...form, slug: form.slug.trim() || makeSlug(form.title) };
    const result = editingId
      ? await supabase.from('articles').update(payload).eq('id', editingId)
      : await supabase.from('articles').insert(payload);
    if (result.error) {
      console.error('article save failed', result.error);
      setError('تعذر حفظ المادة. تحقق من الحقول وحاول مرة أخرى.');
    } else {
      setNotice(editingId ? 'تم تحديث المادة بنجاح.' : 'تمت إضافة المادة إلى غرفة التحرير.');
      setShowForm(false);
      await loadAdminData();
    }
    setSaving(false);
  };

  const removeArticle = async (article: Article) => {
    if (!window.confirm(`حذف «${article.title}»؟`)) return;
    const { error: deleteError } = await supabase.from('articles').delete().eq('id', article.id);
    if (deleteError) {
      console.error('article delete failed', deleteError);
      setError('تعذر حذف المادة.');
    } else {
      setNotice('تم حذف المادة.');
      await loadAdminData();
    }
  };

  const updateFlags = async (article: Article, flags: Partial<Pick<Article, 'is_published' | 'is_featured' | 'is_breaking'>>) => {
    const { error: updateError } = await supabase.from('articles').update(flags).eq('id', article.id);
    if (updateError) {
      console.error('article flag update failed', updateError);
      setError('تعذر تحديث حالة المادة.');
    } else {
      await loadAdminData();
    }
  };

  const uploadImage = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type) || file.size > 5 * 1024 * 1024) {
      setError('اختر صورة JPG أو PNG أو WebP بحجم لا يتجاوز ٥ ميغابايت.');
      return;
    }
    setUploading(true);
    setError('');
    const cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, '-');
    const path = `${session.user.id}/${Date.now()}-${cleanName}`;
    const { error: uploadError } = await supabase.storage.from('media').upload(path, file, { contentType: file.type, upsert: false });
    if (uploadError) {
      console.error('image upload failed', uploadError);
      setError('تعذر رفع الصورة الآن.');
    } else {
      const { data } = supabase.storage.from('media').getPublicUrl(path);
      updateForm('image_url', data.publicUrl);
      setNotice('تم رفع الصورة وإضافتها إلى المادة.');
    }
    setUploading(false);
    event.target.value = '';
  };

  const addAuthor = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!authorForm.name.trim()) return;
    const { error: authorError } = await supabase.from('authors').insert(authorForm);
    if (authorError) {
      console.error('author save failed', authorError);
      setError('تعذر حفظ بيانات الكاتب.');
    } else {
      setAuthorForm({ name: '', role: 'كاتب', bio: '' });
      setNotice('تمت إضافة الكاتب.');
      await loadAdminData();
    }
  };

  const removeAuthor = async (author: Author) => {
    if (!window.confirm(`حذف الكاتب «${author.name}»؟`)) return;
    const { error: authorError } = await supabase.from('authors').delete().eq('id', author.id);
    if (authorError) {
      console.error('author delete failed', authorError);
      setError('تعذر حذف الكاتب.');
    } else {
      await loadAdminData();
    }
  };

  if (loading) return <main className="page-main"><div className="loading-state"><span className="loading-spinner" /> يجري فتح لوحة التحرير...</div></main>;

  return (
    <main className="admin-page">
      <div className="admin-topbar"><div className="admin-container admin-topbar-inner"><button className="admin-brand" onClick={() => onNavigate('/')}><Brand compact /><span>لوحة التحرير</span></button><div className="admin-user"><span>{session.user.email}</span><button onClick={onSignOut}><LogOut size={16} /> خروج</button></div></div></div>
      <div className="admin-container">
        <div className="admin-heading"><div><span className="section-eyebrow">غرفة الأخبار</span><h1>صباح التحرير،<br /><em>لنصنع قصة جيدة.</em></h1><p>أدر المحتوى المنشور، المسودات، والصور من مساحة واحدة.</p></div><button className="solid-button" onClick={startNew}><Plus size={18} /> مادة جديدة</button></div>
        {(notice || error) && <div className={`admin-notice${error ? ' admin-error' : ''}`}>{error || notice}<button onClick={() => { setError(''); setNotice(''); }} aria-label="إغلاق"><X size={15} /></button></div>}
        <div className="dashboard-stats"><div><span><BookOpen size={18} /> إجمالي المواد</span><strong>{articles.length}</strong><small>قصص في غرفة التحرير</small></div><div><span><Check size={18} /> منشور</span><strong>{publishedCount}</strong><small>متاح للقراءة</small></div><div><span><BarChart3 size={18} /> على الواجهة</span><strong>{featuredCount}</strong><small>مادة مميزة</small></div><div><span><SparkIcon /> عاجل</span><strong>{breakingCount}</strong><small>في الشريط العلوي</small></div></div>
        <div className="admin-workspace">
          <aside className="admin-sidebar"><button className={tab === 'articles' ? 'active' : ''} onClick={() => setTab('articles')}><BookOpen size={17} /> المواد <span>{articles.length}</span></button><button className={tab === 'authors' ? 'active' : ''} onClick={() => setTab('authors')}><Users size={17} /> المؤلفون <span>{authors.length}</span></button><button className={tab === 'subscribers' ? 'active' : ''} onClick={() => setTab('subscribers')}><MailIcon /> النشرة <span>{subscribers.length}</span></button><div className="admin-sidebar-note"><span>تذكير تحريري</span><p>كل مادة تجريبية تحمل وسمًا واضحًا قبل النشر.</p></div></aside>
          <section className="admin-content">
            {tab === 'articles' && <>
              <div className="admin-content-heading"><div><span className="section-eyebrow">المكتبة التحريرية</span><h2>كل المواد</h2></div><button className="outline-button" onClick={startNew}><FilePlus2 size={16} /> إضافة مادة</button></div>
              {showForm && <form className="editor-form" onSubmit={saveArticle}><div className="editor-form-header"><div><span className="section-eyebrow">{editingId ? 'تحرير مادة' : 'مادة جديدة'}</span><h3>{editingId ? 'تحديث القصة' : 'أضف قصة إلى المنصة'}</h3></div><button type="button" className="icon-button" onClick={() => setShowForm(false)} aria-label="إغلاق"><X size={18} /></button></div><div className="form-grid"><label className="wide-field"><span>العنوان الرئيسي</span><input required value={form.title} onChange={(event) => { const title = event.target.value; setForm((current) => ({ ...current, title, slug: editingId ? current.slug : makeSlug(title) })); }} placeholder="اكتب عنوانًا واضحًا ومكثفًا" /></label><label><span>التصنيف</span><select value={form.category} onChange={(event) => updateForm('category', event.target.value)}>{categories.map((category) => <option key={category}>{category}</option>)}</select></label><label><span>مدة القراءة بالدقائق</span><input type="number" min="1" max="119" value={form.reading_time} onChange={(event) => updateForm('reading_time', Number(event.target.value))} /></label><label className="wide-field"><span>وصف مختصر</span><textarea rows={2} value={form.excerpt} onChange={(event) => updateForm('excerpt', event.target.value)} placeholder="سطران يقدمان القصة للقارئ" /></label><label className="wide-field"><span>النص الكامل</span><textarea required rows={8} value={form.content} onChange={(event) => updateForm('content', event.target.value)} placeholder="اكتب الفقرات وافصل بينها بسطر فارغ" /></label><label><span>اسم الكاتب</span><input value={form.author_name} onChange={(event) => updateForm('author_name', event.target.value)} /></label><label><span>رابط الصورة</span><input dir="ltr" value={form.image_url} onChange={(event) => updateForm('image_url', event.target.value)} placeholder="https://..." /></label><label className="wide-field"><span>تعليق الصورة</span><input value={form.image_caption} onChange={(event) => updateForm('image_caption', event.target.value)} /></label><label className="wide-field"><span>المصدر والمراجع</span><input value={form.source} onChange={(event) => updateForm('source', event.target.value)} /></label></div><div className="editor-upload"><label className="upload-button"><Upload size={17} /> {uploading ? 'جارٍ الرفع...' : 'رفع صورة من الجهاز'}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={uploadImage} disabled={uploading} /></label><span>JPG، PNG، WebP — حتى ٥ ميغابايت</span>{form.image_url && <img src={form.image_url} alt="معاينة" />}</div><div className="form-switches"><label><input type="checkbox" checked={form.is_published} onChange={(event) => updateForm('is_published', event.target.checked)} /><span>نشر المادة</span></label><label><input type="checkbox" checked={form.is_featured} onChange={(event) => updateForm('is_featured', event.target.checked)} /><span>إبراز على الواجهة</span></label><label><input type="checkbox" checked={form.is_breaking} onChange={(event) => updateForm('is_breaking', event.target.checked)} /><span>إضافة إلى العاجل</span></label><label><input type="checkbox" checked={form.is_demo} onChange={(event) => updateForm('is_demo', event.target.checked)} /><span>محتوى تجريبي</span></label></div><div className="editor-form-actions"><button type="button" className="outline-button" onClick={() => setShowForm(false)}>إلغاء</button><button className="solid-button" disabled={saving}><Save size={17} /> {saving ? 'جارٍ الحفظ...' : 'حفظ المادة'}</button></div></form>}
              <div className="article-admin-list">{articles.map((article) => <div className="article-admin-row" key={article.id}><img src={article.image_url} alt="" /><div className="article-admin-copy"><div><span className={`status-pill ${article.is_published ? 'status-published' : 'status-draft'}`}>{article.is_published ? 'منشور' : 'مسودة'}</span>{article.is_demo && <span className="status-pill status-demo">تجريبي</span>}{article.is_featured && <span className="status-pill status-featured">واجهة</span>}</div><strong>{article.title}</strong><span>{article.category} · {formatArabicDate(article.published_at)}</span></div><div className="article-row-actions"><button onClick={() => void updateFlags(article, { is_published: !article.is_published })} title={article.is_published ? 'إخفاء' : 'نشر'}>{article.is_published ? <Check size={16} /> : <BookOpen size={16} />}</button><button onClick={() => void updateFlags(article, { is_featured: !article.is_featured })} title="الواجهة"><BarChart3 size={16} /></button><button onClick={() => startEdit(article)} title="تحرير"><Pencil size={16} /></button><button className="danger-button" onClick={() => void removeArticle(article)} title="حذف"><Trash2 size={16} /></button></div></div>)}</div>
            </>}
            {tab === 'authors' && <div className="management-panel"><div className="admin-content-heading"><div><span className="section-eyebrow">الأصوات خلف القصص</span><h2>المؤلفون</h2></div></div><form className="author-form" onSubmit={addAuthor}><input required value={authorForm.name} onChange={(event) => setAuthorForm({ ...authorForm, name: event.target.value })} placeholder="اسم المؤلف" /><input value={authorForm.role} onChange={(event) => setAuthorForm({ ...authorForm, role: event.target.value })} placeholder="الصفة" /><input value={authorForm.bio} onChange={(event) => setAuthorForm({ ...authorForm, bio: event.target.value })} placeholder="نبذة قصيرة" /><button className="solid-button"><Plus size={16} /> إضافة</button></form><div className="author-list">{authors.map((author) => <div className="author-row" key={author.id}><div className="author-avatar">{author.name.slice(0, 1)}</div><div><strong>{author.name}</strong><span>{author.role}</span><p>{author.bio}</p></div><button className="danger-button" onClick={() => void removeAuthor(author)}><Trash2 size={16} /></button></div>)}</div></div>}
            {tab === 'subscribers' && <div className="management-panel"><div className="admin-content-heading"><div><span className="section-eyebrow">صوت يصل إليهم</span><h2>مشتركو النشرة</h2></div><span className="result-count">{subscribers.length} مشترك</span></div><div className="subscriber-list">{subscribers.length ? subscribers.map((subscriber) => <div key={subscriber.id}><MailIcon /><span dir="ltr">{subscriber.email}</span><time>{formatArabicDate(subscriber.created_at)}</time></div>) : <div className="empty-state"><MailIcon /><strong>لا يوجد مشتركون بعد</strong><span>ستظهر عناوين البريد هنا بعد الاشتراك من الواجهة.</span></div>}</div></div>}
          </section>
        </div>
      </div>
    </main>
  );
}

function SparkIcon() {
  return <span className="spark-icon">✦</span>;
}

function MailIcon() {
  return <span className="mail-icon"><Mail size={15} /></span>;
}
