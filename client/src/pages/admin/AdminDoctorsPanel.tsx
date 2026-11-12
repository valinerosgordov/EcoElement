import { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { BlogArticleCategory } from '../../types';
import type { BlogArticle, UpsertBlogArticleData } from '../../types';

type Kind = 'Видео' | 'Исследования' | 'Патенты';
type Form = UpsertBlogArticleData & { id?: number };
const input = 'w-full rounded-xl border border-sage/40 bg-white p-3 text-sm';
const empty = (kind: Kind): Form => ({ title: '', excerpt: '', contentHtml: '', category: BlogArticleCategory.Doctors, subcategory: kind, tags: ['Для врачей', kind], sourceUrl: '', videoUrl: '', isPublished: true });

export function AdminDoctorsPanel() {
  const [items, setItems] = useState<BlogArticle[]>([]);
  const [kind, setKind] = useState<Kind>('Видео');
  const [form, setForm] = useState<Form | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    let active = true;
    const load = async () => {
      const first = await api.admin.getBlogArticles();
      const rest = await Promise.all(Array.from({ length: Math.max(0, Math.ceil(first.totalCount / first.pageSize) - 1) }, (_, i) => api.admin.getBlogArticles(i + 2)));
      if (active) setItems([...first.articles, ...rest.flatMap(p => p.articles)].filter(a => a.category === BlogArticleCategory.Doctors));
    };
    void load().catch(() => { if (active) setError('Не удалось загрузить материалы.'); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [revision]);
  const category = (article: BlogArticle) => article.videoUrl || /видео|лекц/i.test(article.subcategory ?? '') ? 'Видео' : /патент/i.test(article.subcategory ?? article.title) ? 'Патенты' : 'Исследования';
  const edit = async (item: BlogArticle) => {
    setBusy(true); setError(''); setMessage('');
    try { const detail = await api.admin.getBlogArticle(item.id); setForm({ ...detail, subcategory: category(item) }); }
    catch { setError('Не удалось открыть материал. Повторите попытку.'); }
    finally { setBusy(false); }
  };
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setBusy(true); setError(''); setMessage('');
    try {
      const data = { ...form, excerpt: form.excerpt || form.title };
      if (form.id) await api.admin.updateBlogArticle(form.id, data); else await api.admin.createBlogArticle(data);
      setForm(null); setRevision(v => v + 1); setMessage('Материал сохранён. Изменения доступны на странице «Для врачей».');
    } catch (e) { setError(e instanceof Error ? e.message : 'Не удалось сохранить материал.'); }
    finally { setBusy(false); }
  };
  const remove = async (id: number) => {
    if (!window.confirm('Удалить материал?')) return;
    setBusy(true); setError('');
    try { await api.admin.deleteBlogArticle(id); setRevision(v => v + 1); setMessage('Материал удалён.'); }
    catch (e) { setError(e instanceof Error ? e.message : 'Не удалось удалить материал.'); }
    finally { setBusy(false); }
  };
  const uploadVideo = async (file?: File) => {
    if (!file) return;
    setBusy(true); setError('');
    try { const { url } = await api.admin.uploadVideo(file); setForm(current => current ? { ...current, videoUrl: url } : current); }
    catch (e) { setError(e instanceof Error ? e.message : 'Не удалось загрузить видео.'); }
    finally { setBusy(false); }
  };
  const upload = async (file?: File) => {
    if (!file) return;
    setBusy(true); setError('');
    try { const { url } = await api.admin.uploadDocument(file); setForm(current => current ? { ...current, sourceUrl: url } : current); }
    catch (e) { setError(e instanceof Error ? e.message : 'Не удалось загрузить документ.'); }
    finally { setBusy(false); }
  };
  return <div className="space-y-6">
    <div><h2 className="text-xl font-semibold">Материалы для врачей</h2><p className="mt-2 text-sm text-warm-gray">Здесь можно переименовать видео, добавить исследование или патент и загрузить презентацию. Опубликованные материалы появляются в разделе «Для врачей».</p></div>
    <div className="flex flex-wrap gap-2">{(['Видео', 'Исследования', 'Патенты'] as const).map(value => <button key={value} disabled={busy} aria-pressed={kind === value} onClick={() => { setKind(value); setForm(null); setError(''); setMessage(''); }} className={`rounded-xl border px-4 py-2 ${kind === value ? 'bg-charcoal text-white' : 'bg-white'}`}>{value}</button>)}</div>
    {error && <div role="alert" className="text-red-700">{error} {!form && <button className="ml-2 underline" onClick={() => { setError(''); setLoading(true); setRevision(v => v + 1); }}>Повторить</button>}</div>}
    {message && <p role="status" className="text-green-700">{message}</p>}
    {loading ? <p role="status">Загрузка…</p> : <>
      {!form && <button disabled={busy} onClick={() => { setForm(empty(kind)); setMessage(''); setError(''); }} className="btn-m btn-m-primary">{kind === 'Видео' ? 'Добавить видео' : kind === 'Патенты' ? 'Добавить патент' : 'Добавить исследование'}</button>}
      {form && <form onSubmit={save} className="max-w-3xl space-y-4 rounded-2xl border border-sage/30 bg-white p-6">
        <label className="block">Название<input required maxLength={300} value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} className={input} /></label>
        <label className="block">Краткое описание<textarea value={form.excerpt} onChange={e => setForm({ ...form, excerpt: e.target.value })} className={input} rows={3} /></label>
        {kind === 'Видео' ? <><label className="block">Загрузить видео<input type="file" accept="video/mp4,video/webm" disabled={busy} onChange={e => { void uploadVideo(e.target.files?.[0]); e.target.value = ''; }} className="mt-2 block w-full text-sm" /></label><p className="text-sm text-warm-gray">MP4 или WEBM до 20 МБ. После загрузки нажмите «Сохранить».</p><label className="block">Ссылка на видео<input required value={form.videoUrl ?? ''} onChange={e => setForm({ ...form, videoUrl: e.target.value })} className={input} placeholder="/media/doctors/video.mp4 или https://..." /></label></> : <>
          <label className="block">Загрузить PDF или презентацию<input type="file" accept=".pdf,.ppt,.pptx" disabled={busy} onChange={e => { void upload(e.target.files?.[0]); e.target.value = ''; }} className="mt-2 block w-full text-sm" /></label>
          <p className="text-sm text-warm-gray">PDF, PPT, PPTX — до 20 МБ. После загрузки нажмите «Сохранить».</p>
          <label className="block">Ссылка на документ<input required value={form.sourceUrl ?? ''} onChange={e => setForm({ ...form, sourceUrl: e.target.value })} className={input} placeholder="Заполняется после загрузки файла" /></label>
          {form.sourceUrl && <a href={form.sourceUrl} target="_blank" rel="noreferrer" className="inline-block underline">Открыть документ</a>}
        </>}
        <label className="flex items-center gap-2"><input type="checkbox" checked={form.isPublished} onChange={e => setForm({ ...form, isPublished: e.target.checked })} />Опубликовать на сайте</label>
        <div className="flex gap-3"><button disabled={busy} type="submit" className="btn-m btn-m-primary">{busy ? 'Подождите…' : 'Сохранить'}</button><button disabled={busy} type="button" onClick={() => setForm(null)} className="btn-m border border-line">Отмена</button></div>
      </form>}
      <div className="space-y-3">{items.filter(a => category(a) === kind).map(item => <article key={item.id} className="flex flex-col gap-3 rounded-xl border border-sage/30 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0"><h3 className="font-medium break-words">{item.title}</h3><p className="mt-1 text-sm text-warm-gray">{item.isPublished ? 'Опубликовано' : 'Черновик'}</p></div>
        <div className="flex gap-3"><button disabled={busy} onClick={() => void edit(item)} className="shrink-0 text-sm text-forest underline">Редактировать</button><button disabled={busy} onClick={() => void remove(item.id)} className="shrink-0 text-sm text-red-600 underline">Удалить</button></div>
      </article>)}</div>
    </>}
  </div>;
}
