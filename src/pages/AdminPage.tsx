import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import { BarChart3, BookOpen, Check, CheckCircle2, FilePlus2, LogOut, Mail, Pencil, Plus, Save, Send, Settings, ShieldCheck, Trash2, Upload, UserPlus, Users, X } from 'lucide-react';
import type { Session } from '@supabase/supabase-js';
import { Brand } from '@/components/Brand';
import { formatArabicDate, makeSlug } from '@/lib/format';
import { supabase } from '@/lib/supabase';
import type { Article, ArticleInput, ApprovalStatus, Author, NewsletterSubscriber, Profile, SiteSettings } from '@/lib/types';

type AdminPageProps = {
  session: Session;
  profile: Profile;
  onSignOut: () => void;
  onNavigate: (href: string) => void;
};

type AdminTab = 'articles' | 'authors' | 'subscribers' | 'editors' | 'settings';

const categories = ['أخبار الجامعة', 'العراق', 'العالم', 'تقنيات الإعلام الرقمي', 'تقارير وتحقيقات', 'حوارات', 'مقالات ورأي', 'الصورة الفوتوغرافية', 'مشاريع طلابية'];

const approvalLabels: Record<ApprovalStatus, string> = {
  draft: 'مسودة',
  pending: 'بانتظار الموافقة',
  approved: 'معتمد',
  rejected: 'مرفوض',
};

const emptyArticle = (): ArticleInput => ({
  slug: '', title: '', excerpt: '', content: '', category: categories[0], author_name: 'فريق الصورة والخبر', author_bio: '', image_url: '', image_caption: '', source: 'مادة تحريرية تجريبية — لا تمثل خبرًا موثقًا', reading_time: 5, published_at: new Date().toISOString(), is_published: false, is_featured: false, is_breaking: false, is_demo: true, approval_status: 'draft',
});

// Publish flags are never written directly: moderation goes through server-side RPCs.
const contentFields = (form: ArticleInput, slug: string, approvalStatus: ApprovalStatus) => ({
  slug, title: form.title, excerpt: form.excerpt, content: form.content, category: form.category,
  author_name: form.author_name, author_bio: form.author_bio, image_url: form.image_url,
  image_caption: form.image_caption, source: form.source, reading_time: form.reading_time,
  published_at: form.published_at, is_demo: form.is_demo, approval_status: approvalStatus,
});

export function AdminPage({ session, profile, onSignOut, onNavigate }: AdminPageProps) {
  const isSuperAdmin = profile.role === 'super_admin';
  const [tab, setTab] = useState<AdminTab>('articles');
  const [articles, setArticles] = useState<Article[]>([]);
  const [authors, setAuthors] = useState<Author[]>([]);
  const [subscribers, setSubscribers] = useState<NewsletterSubscriber[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [settingsForm, setSettingsForm] = useState({ instagram_url: '', facebook_url: '', contact_email: '' });
  const [inviteForm, setInviteForm] = useState({ email: '', displayName: '' });
  const [form, setForm] = useState<ArticleInput>(emptyArticle());
  const [formApproval, setFormApproval] = useState<ApprovalStatus>('draft');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingOwnUnpublished, setEditingOwnUnpublished] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [authorForm, setAuthorForm] = useState({ name: '', role: 'كاتب', bio: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [inviting, setInviting] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const loadAdminData = async () => {
    setLoading(true);
    const [articleResult, authorResult, subscriberResult, profileResult, settingsResult] = await Promise.all([
      supabase.from('articles').select('*').order('created_at', { ascending: false }),
      isSuperAdmin ? supabase.from('authors').select('*').order('created_at', { ascending: false }) : Promise.resolve({ data: [], error: null }),
      isSuperAdmin ? supabase.from('newsletter_subscribers').select('*').order('created_at', { ascending: false }) : Promise.resolve({ data: [], error: null }),
      isSuperAdmin ? supabase.from('profiles').select('*').order('created_at', { ascending: false }) : Promise.resolve({ data: [], error: null }),
      isSuperAdmin ? supabase.from('site_settings').select('*').eq('id', true).maybeSingle() : Promise.resolve({ data: null, error: null }),
    ]);
    if (articleResult.error || authorResult.error || subscriberResult.error || profileResult.error || settingsResult.error) {
      console.error('admin data load failed', { articleResult, authorResult, subscriberResult, profileResult, settingsResult });
      setError('تعذر تحميل بعض بيانات لوحة التحرير. حاول تحديث الصفحة.');
    } else {
      setArticles((articleResult.data as Article[]) || []);
      if (isSuperAdmin) {
        setAuthors((authorResult.data as Author[]) || []);
        setSubscribers((subscriberResult.data as NewsletterSubscriber[]) || []);
        setProfiles((profileResult.data as Profile[]) || []);
        if (settingsResult.data) {
          const loaded = settingsResult.data as SiteSettings;
          setSettings(loaded);
          setSettingsForm({ instagram_url: loaded.instagram_url || '', facebook_url: loaded.facebook_url || '', contact_email: loaded.contact_email || '' });
        }
      }
      setError('');
    }
    setLoading(false);
  };

  useEffect(() => {
    void loadAdminData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const publishedCount = useMemo(() => articles.filter((article) => article.is_published).length, [articles]);
  const pendingCount = useMemo(() => articles.filter((article) => article.approval_status === 'pending').length, [articles]);
  const featuredCount = useMemo(() => articles.filter((article) => article.is_featured).length, [articles]);
  const breakingCount = useMemo(() => articles.filter((article) => article.is_breaking).length, [articles]);

  const updateForm = <K extends keyof ArticleInput>(key: K, value: ArticleInput[K]) => setForm((current) => ({ ...current, [key]: value }));

  const startNew = () => {
    setEditingId(null);
    setForm(emptyArticle());
    setFormApproval('draft');
    setEditingOwnUnpublished(false);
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
      approval_status: article.approval_status,
    };
    setEditingId(article.id);
    setForm(editable);
    setFormApproval(article.approval_status);
    setEditingOwnUnpublished(!article.is_published && article.created_by === session.user.id);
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
    const slug = form.slug.trim() || makeSlug(form.title);
    const payload = contentFields(form, slug, formApproval);
    const result = editingId
      ? await supabase.from('articles').update(payload).eq('id', editingId)
      : await supabase.from('articles').insert(payload);
    if (result.error) {
      console.error('article save failed', result.error);
      setError('تعذر حفظ المادة. تحقق من الحقول وحاول مرة أخرى.');
    } else {
      setNotice(editingId ? 'تم تحديث المادة بنجاح.' : formApproval === 'pending' ? 'أُرسلت المادة إلى المدير الأعلى للموافقة.' : 'تم حفظ المادة كمسودة.');
      setShowForm(false);
      await loadAdminData();
    }
    setSaving(false);
  };

  const submitForApproval = async (article: Article, approvalStatus: ApprovalStatus) => {
    const { error: updateError } = await supabase.from('articles').update({ approval_status: approvalStatus }).eq('id', article.id);
    if (updateError) {
      console.error('approval submit failed', updateError);
      setError('تعذر تحديث حالة المادة.');
    } else {
      setNotice(approvalStatus === 'pending' ? 'أُرسلت المادة إلى المدير الأعلى للموافقة.' : 'أُعيدت المادة إلى المسودات.');
      await loadAdminData();
    }
  };

  const moderate = async (article: Article, changes: Partial<Pick<Article, 'approval_status' | 'is_published' | 'is_featured' | 'is_breaking'>>) => {
    const { error: rpcError } = await supabase.rpc('moderate_article', {
      p_article_id: article.id,
      p_approval_status: changes.approval_status ?? article.approval_status,
      p_is_published: changes.is_published ?? article.is_published,
      p_is_featured: changes.is_featured ?? article.is_featured,
      p_is_breaking: changes.is_breaking ?? article.is_breaking,
    });
    if (rpcError) {
      console.error('moderation failed', rpcError);
      setError('تعذر تنفيذ إجراء النشر. قد تكون المادة غير معتمدة بعد.');
    } else {
      setNotice('تم تحديث حالة المادة.');
      await loadAdminData();
    }
  };

  const removeArticle = async (article: Article) => {
    if (!window.confirm(`حذف «${article.title}»؟`)) return;
    const { error: deleteError } = await supabase.rpc('delete_article', { p_article_id: article.id });
    if (deleteError) {
      console.error('article delete failed', deleteError);
      setError('تعذر حذف المادة.');
    } else {
      setNotice('تم حذف المادة.');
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

  const inviteEditor = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const email = inviteForm.email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('أدخل بريدًا إلكترونيًا صحيحًا.');
      return;
    }
    setInviting(true);
    setError('');
    try {
      const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/invite-editor`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${session.access_token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, displayName: inviteForm.displayName.trim() }),
      });
      if (!response.ok) {
        console.error('invite editor failed', await response.text());
        setError('تعذر إرسال الدعوة. قد يكون البريد مستخدمًا من قبل.');
      } else {
        setNotice(`أُرسلت دعوة المحرر إلى ${email}.`);
        setInviteForm({ email: '', displayName: '' });
      }
    } catch (inviteCause) {
      console.error('invite editor failed', inviteCause);
      setError('تعذر إرسال الدعوة الآن. حاول مرة أخرى.');
    }
    setInviting(false);
  };

  const setEditorAccess = async (target: Profile, role: 'visitor' | 'editor', status: 'active' | 'suspended') => {
    if (target.id === profile.id) return;
    const { error: rpcError } = await supabase.rpc('set_editor_access', { p_profile_id: target.id, p_role: role, p_status: status });
    if (rpcError) {
      console.error('set editor access failed', rpcError);
      setError('تعذر تحديث صلاحيات المستخدم.');
    } else {
      setNotice(`تم تحديث وصول ${target.display_name}.`);
      await loadAdminData();
    }
  };

  const saveSettings = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    const { error: rpcError } = await supabase.rpc('save_site_settings', {
      p_instagram_url: settingsForm.instagram_url.trim(),
      p_facebook_url: settingsForm.facebook_url.trim(),
      p_contact_email: settingsForm.contact_email.trim(),
    });
    if (rpcError) {
      console.error('save settings failed', rpcError);
      setError('تعذر حفظ الإعدادات. تحقق من صيغة الروابط والبريد.');
    } else {
      setNotice('تم حفظ روابط التواصل وستظهر في الموقع.');
      await loadAdminData();
    }
    setSaving(false);
  };

  if (loading) return <main className="page-main"><div className="loading-state"><span className="loading-spinner" /> يجري فتح لوحة التحرير...</div></main>;

  const roleLabel = isSuperAdmin ? 'المدير الأعلى' : 'محرر';

  return (
    <main className="admin-page">
      <div className="admin-topbar"><div className="admin-container admin-topbar-inner"><button className="admin-brand" onClick={() => onNavigate('/')}><Brand compact /><span>لوحة التحرير</span></button><div className="admin-user"><span>{session.user.email}</span><button onClick={onSignOut}><LogOut size={16} /> خروج</button></div></div></div>
      <div className="admin-container">
        <div className="admin-heading"><div><span className="section-eyebrow">غرفة الأخبار · {roleLabel}</span><h1>صباح التحرير،<br /><em>لنصنع قصة جيدة.</em></h1><p>{isSuperAdmin ? 'أدر المحتوى، المحررين، وروابط الموقع من مساحة واحدة.' : 'اكتب مسوداتك وارفع صورك وأرسلها للموافقة.'}</p></div><button className="solid-button" onClick={startNew}><Plus size={18} /> مادة جديدة</button></div>
        {(notice || error) && <div className={`admin-notice${error ? ' admin-error' : ''}`}>{error || notice}<button onClick={() => { setError(''); setNotice(''); }} aria-label="إغلاق"><X size={15} /></button></div>}
        <div className="dashboard-stats"><div><span><BookOpen size={18} /> إجمالي المواد</span><strong>{articles.length}</strong><small>قصص في غرفة التحرير</small></div><div><span><Check size={18} /> منشور</span><strong>{publishedCount}</strong><small>متاح للقراءة</small></div>{isSuperAdmin ? <><div><span><BarChart3 size={18} /> على الواجهة</span><strong>{featuredCount}</strong><small>مادة مميزة</small></div><div><span><SparkIcon /> عاجل</span><strong>{breakingCount}</strong><small>في الشريط العلوي</small></div></> : <div><span><Send size={18} /> بانتظار الموافقة</span><strong>{pendingCount}</strong><small>أُرسلت إلى المدير</small></div>}</div>
        <div className="admin-workspace">
          <aside className="admin-sidebar">
            <button className={tab === 'articles' ? 'active' : ''} onClick={() => setTab('articles')}><BookOpen size={17} /> المواد <span>{articles.length}</span></button>
            {isSuperAdmin && <>
              <button className={tab === 'editors' ? 'active' : ''} onClick={() => setTab('editors')}><ShieldCheck size={17} /> المحررون <span>{profiles.length}</span></button>
              <button className={tab === 'authors' ? 'active' : ''} onClick={() => setTab('authors')}><Users size={17} /> المؤلفون <span>{authors.length}</span></button>
              <button className={tab === 'subscribers' ? 'active' : ''} onClick={() => setTab('subscribers')}><MailIcon /> النشرة <span>{subscribers.length}</span></button>
              <button className={tab === 'settings' ? 'active' : ''} onClick={() => setTab('settings')}><Settings size={17} /> الإعدادات</button>
            </>}
            <div className="admin-sidebar-note"><span>تذكير تحريري</span><p>{isSuperAdmin ? 'النشر يتطلب اعتماد المادة أولًا، ثم إتاحتها للقراءة.' : 'كل مادة تجريبية تحمل وسمًا واضحًا قبل النشر.'}</p></div>
          </aside>
          <section className="admin-content">
            {tab === 'articles' && <>
              <div className="admin-content-heading"><div><span className="section-eyebrow">المكتبة التحريرية</span><h2>كل المواد</h2></div><button className="outline-button" onClick={startNew}><FilePlus2 size={16} /> إضافة مادة</button></div>
              {showForm && <form className="editor-form" onSubmit={saveArticle}><div className="editor-form-header"><div><span className="section-eyebrow">{editingId ? 'تحرير مادة' : 'مادة جديدة'}</span><h3>{editingId ? 'تحديث القصة' : 'أضف قصة إلى المنصة'}</h3></div><button type="button" className="icon-button" onClick={() => setShowForm(false)} aria-label="إغلاق"><X size={18} /></button></div><div className="form-grid"><label className="wide-field"><span>العنوان الرئيسي</span><input required value={form.title} onChange={(event) => { const title = event.target.value; setForm((current) => ({ ...current, title, slug: editingId ? current.slug : makeSlug(title) })); }} placeholder="اكتب عنوانًا واضحًا ومكثفًا" /></label><label><span>التصنيف</span><select value={form.category} onChange={(event) => updateForm('category', event.target.value)}>{categories.map((category) => <option key={category}>{category}</option>)}</select></label><label><span>مدة القراءة بالدقائق</span><input type="number" min="1" max="119" value={form.reading_time} onChange={(event) => updateForm('reading_time', Number(event.target.value))} /></label><label className="wide-field"><span>وصف مختصر</span><textarea rows={2} value={form.excerpt} onChange={(event) => updateForm('excerpt', event.target.value)} placeholder="سطران يقدمان القصة للقارئ" /></label><label className="wide-field"><span>النص الكامل</span><textarea required rows={8} value={form.content} onChange={(event) => updateForm('content', event.target.value)} placeholder="اكتب الفقرات وافصل بينها بسطر فارغ" /></label><label><span>اسم الكاتب</span><input value={form.author_name} onChange={(event) => updateForm('author_name', event.target.value)} /></label><label><span>رابط الصورة</span><input dir="ltr" value={form.image_url} onChange={(event) => updateForm('image_url', event.target.value)} placeholder="https://..." /></label><label className="wide-field"><span>تعليق الصورة</span><input value={form.image_caption} onChange={(event) => updateForm('image_caption', event.target.value)} /></label><label className="wide-field"><span>المصدر والمراجع</span><input value={form.source} onChange={(event) => updateForm('source', event.target.value)} /></label></div><div className="editor-upload"><label className="upload-button"><Upload size={17} /> {uploading ? 'جارٍ الرفع...' : 'رفع صورة من الجهاز'}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={uploadImage} disabled={uploading} /></label><span>JPG، PNG، WebP — حتى ٥ ميغابايت</span>{form.image_url && <img src={form.image_url} alt="معاينة" />}</div><div className="form-switches"><label><input type="checkbox" checked={form.is_demo} onChange={(event) => updateForm('is_demo', event.target.checked)} /><span>محتوى تجريبي</span></label>{(!isSuperAdmin || (editingId && editingOwnUnpublished)) && <label><span>حالة التحرير</span><select value={formApproval} onChange={(event) => setFormApproval(event.target.value as ApprovalStatus)}><option value="draft">مسودة</option><option value="pending">إرسال للموافقة</option></select></label>}{isSuperAdmin && <span className="form-hint">النشر والإبراز يتم من أزرار المادة بعد اعتمادها.</span>}</div><div className="editor-form-actions"><button type="button" className="outline-button" onClick={() => setShowForm(false)}>إلغاء</button><button className="solid-button" disabled={saving}><Save size={17} /> {saving ? 'جارٍ الحفظ...' : 'حفظ المادة'}</button></div></form>}
              <div className="article-admin-list">{articles.map((article) => {
                const ownUnpublished = !article.is_published && article.created_by === session.user.id;
                const canEditRow = isSuperAdmin || ownUnpublished;
                return (
                  <div className="article-admin-row" key={article.id}>
                    <img src={article.image_url} alt="" />
                    <div className="article-admin-copy">
                      <div>
                        <span className={`status-pill ${article.is_published ? 'status-published' : 'status-draft'}`}>{article.is_published ? 'منشور' : 'غير منشور'}</span>
                        <span className={`status-pill status-${article.approval_status}`}>{approvalLabels[article.approval_status]}</span>
                        {article.is_demo && <span className="status-pill status-demo">تجريبي</span>}
                        {article.is_featured && <span className="status-pill status-featured">واجهة</span>}
                      </div>
                      <strong>{article.title}</strong>
                      <span>{article.category} · {formatArabicDate(article.published_at)}</span>
                    </div>
                    <div className="article-row-actions">
                      {isSuperAdmin && <>
                        {article.approval_status !== 'approved' && <button onClick={() => void moderate(article, { approval_status: 'approved' })} title="اعتماد المادة"><CheckCircle2 size={16} /></button>}
                        {article.approval_status === 'approved' && !article.is_published && <button onClick={() => void moderate(article, { is_published: true })} title="نشر"><BookOpen size={16} /></button>}
                        {article.is_published && <button onClick={() => void moderate(article, { is_published: false })} title="إخفاء عن القراء"><Check size={16} /></button>}
                        {article.is_published && <button onClick={() => void moderate(article, { is_featured: !article.is_featured })} title="إبراز على الواجهة"><BarChart3 size={16} /></button>}
                        {article.approval_status === 'pending' && <button onClick={() => void moderate(article, { approval_status: 'rejected', is_published: false, is_featured: false, is_breaking: false })} title="رفض" className="danger-button"><X size={16} /></button>}
                      </>}
                      {!isSuperAdmin && article.approval_status === 'draft' && <button onClick={() => void submitForApproval(article, 'pending')} title="إرسال للموافقة"><Send size={16} /></button>}
                      {!isSuperAdmin && article.approval_status === 'pending' && <button onClick={() => void submitForApproval(article, 'draft')} title="إعادة إلى المسودة"><Check size={16} /></button>}
                      {canEditRow && <button onClick={() => startEdit(article)} title="تحرير"><Pencil size={16} /></button>}
                      {isSuperAdmin && <button className="danger-button" onClick={() => void removeArticle(article)} title="حذف"><Trash2 size={16} /></button>}
                    </div>
                  </div>
                );
              })}</div>
            </>}
            {isSuperAdmin && tab === 'editors' && <div className="management-panel"><div className="admin-content-heading"><div><span className="section-eyebrow">فريق غرفة التحرير</span><h2>إدارة المحررين</h2></div></div><form className="author-form invite-form" onSubmit={inviteEditor}><input type="email" required dir="ltr" value={inviteForm.email} onChange={(event) => setInviteForm({ ...inviteForm, email: event.target.value })} placeholder="email@example.com" /><input value={inviteForm.displayName} onChange={(event) => setInviteForm({ ...inviteForm, displayName: event.target.value })} placeholder="اسم المحرر" /><button className="solid-button" disabled={inviting}><UserPlus size={16} /> {inviting ? 'جارٍ الإرسال...' : 'دعوة محرر'}</button></form><p className="panel-hint">تُرسل الدعوة بالبريد، ولا يمكن لأي زائر إنشاء حساب تحرير بنفسه.</p><div className="editor-access-list">{profiles.map((row) => (
              <div className="editor-access-row" key={row.id}>
                <div className="editor-access-copy">
                  <strong>{row.display_name}</strong>
                  <span dir="ltr">{row.email}</span>
                  <div><span className={`status-pill ${row.role === 'super_admin' ? 'status-featured' : row.role === 'editor' ? 'status-published' : 'status-draft'}`}>{row.role === 'super_admin' ? 'مدير أعلى' : row.role === 'editor' ? 'محرر' : 'زائر'}</span><span className={`status-pill ${row.status === 'active' ? 'status-published' : 'status-rejected'}`}>{row.status === 'active' ? 'نشط' : 'معلّق'}</span></div>
                </div>
                {row.id !== profile.id && <div className="article-row-actions">
                  <button onClick={() => void setEditorAccess(row, 'editor', 'active')} title="تعيين محررًا نشطًا"><UserPlus size={16} /></button>
                  <button onClick={() => void setEditorAccess(row, 'visitor', 'active')} title='تحويل إلى زائر'><Users size={16} /></button>
                  <button onClick={() => void setEditorAccess(row, row.role, 'suspended')} title="تعليق الوصول" className="danger-button"><X size={16} /></button>
                </div>}
              </div>
            ))}</div></div>}
            {isSuperAdmin && tab === 'settings' && <div className="management-panel"><div className="admin-content-heading"><div><span className="section-eyebrow">روابط المنصة الرسمية</span><h2>إعدادات الموقع</h2></div></div><form className="author-form invite-form" onSubmit={saveSettings}><input dir="ltr" required value={settingsForm.instagram_url} onChange={(event) => setSettingsForm({ ...settingsForm, instagram_url: event.target.value })} placeholder="https://www.instagram.com/..." /><input dir="ltr" required value={settingsForm.facebook_url} onChange={(event) => setSettingsForm({ ...settingsForm, facebook_url: event.target.value })} placeholder="https://www.facebook.com/..." /><input dir="ltr" type="email" required value={settingsForm.contact_email} onChange={(event) => setSettingsForm({ ...settingsForm, contact_email: event.target.value })} placeholder="news@image-news.iq" /><button className="solid-button" disabled={saving}><Save size={16} /> {saving ? 'جارٍ الحفظ...' : 'حفظ الروابط'}</button></form><p className="panel-hint">تُعرض هذه الروابط في تذييل الموقع وفي الشريط العلوي، ويجب أن تبدأ بروابط إنستغرام وفيسبوك الرسمية الصحيحة.</p></div>}
            {isSuperAdmin && tab === 'authors' && <div className="management-panel"><div className="admin-content-heading"><div><span className="section-eyebrow">الأصوات خلف القصص</span><h2>المؤلفون</h2></div></div><form className="author-form" onSubmit={addAuthor}><input required value={authorForm.name} onChange={(event) => setAuthorForm({ ...authorForm, name: event.target.value })} placeholder="اسم المؤلف" /><input value={authorForm.role} onChange={(event) => setAuthorForm({ ...authorForm, role: event.target.value })} placeholder="الصفة" /><input value={authorForm.bio} onChange={(event) => setAuthorForm({ ...authorForm, bio: event.target.value })} placeholder="نبذة قصيرة" /><button className="solid-button"><Plus size={16} /> إضافة</button></form><div className="author-list">{authors.map((author) => <div className="author-row" key={author.id}><div className="author-avatar">{author.name.slice(0, 1)}</div><div><strong>{author.name}</strong><span>{author.role}</span><p>{author.bio}</p></div><button className="danger-button" onClick={() => void removeAuthor(author)}><Trash2 size={16} /></button></div>)}</div></div>}
            {isSuperAdmin && tab === 'subscribers' && <div className="management-panel"><div className="admin-content-heading"><div><span className="section-eyebrow">صوت يصل إليهم</span><h2>مشتركو النشرة</h2></div><span className="result-count">{subscribers.length} مشترك</span></div><div className="subscriber-list">{subscribers.length ? subscribers.map((subscriber) => <div key={subscriber.id}><MailIcon /><span dir="ltr">{subscriber.email}</span><time>{formatArabicDate(subscriber.created_at)}</time></div>) : <div className="empty-state"><MailIcon /><strong>لا يوجد مشتركون بعد</strong><span>ستظهر عناوين البريد هنا بعد الاشتراك من الواجهة.</span></div>}</div></div>}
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
