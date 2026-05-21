import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileText, Globe2, Loader2, Pencil, Plus, Trash2 } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { api } from '../../services/api';
import { BlogArticleCategory } from '../../types';
import type { BlogArticle, BlogArticleCategory as BlogCategoryValue, UpsertBlogArticleData } from '../../types';

interface BlogFormState {
  id?: number;
  title: string;
  slug: string;
  excerpt: string;
  contentHtml: string;
  coverImageUrl: string;
  category: BlogCategoryValue;
  tagsText: string;
  sourceUrl: string;
  sourceName: string;
  isPublished: boolean;
}

const emptyForm: BlogFormState = {
  title: '',
  slug: '',
  excerpt: '',
  contentHtml: '',
  coverImageUrl: '',
  category: BlogArticleCategory.UsefulMaterials,
  tagsText: '',
  sourceUrl: '',
  sourceName: '',
  isPublished: false,
};

const inputCls = 'w-full rounded-xl border border-sage/40 bg-offwhite px-4 py-2.5 text-sm focus:outline-none focus:border-forest';
const labelCls = 'mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.16em] text-warm-gray';

function toForm(article: BlogArticle & { contentHtml?: string | null }): BlogFormState {
  return {
    id: article.id,
    title: article.title,
    slug: article.slug,
    excerpt: article.excerpt,
    contentHtml: article.contentHtml ?? '',
    coverImageUrl: article.coverImageUrl ?? '',
    category: article.category,
    tagsText: article.tags.join(', '),
    sourceUrl: article.sourceUrl ?? '',
    sourceName: article.sourceName ?? '',
    isPublished: article.isPublished,
  };
}

function toPayload(form: BlogFormState): UpsertBlogArticleData {
  return {
    title: form.title,
    slug: form.slug || undefined,
    excerpt: form.excerpt,
    contentHtml: form.contentHtml,
    coverImageUrl: form.coverImageUrl || null,
    category: form.category,
    tags: form.tagsText.split(',').map((tag) => tag.trim()).filter(Boolean),
    sourceUrl: form.sourceUrl || null,
    sourceName: form.sourceName || null,
    isPublished: form.isPublished,
  };
}

function categoryLabel(value: BlogCategoryValue) {
  return value === BlogArticleCategory.Experts ? 'Эксперты' : 'Полезные материалы';
}

export function AdminBlogPanel() {
  const [articles, setArticles] = useState<BlogArticle[]>([]);
  const [form, setForm] = useState<BlogFormState>(emptyForm);
  const [parseUrl, setParseUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [parsing, setParsing] = useState(false);

  const loadArticles = async () => {
    const response = await api.admin.getBlogArticles();
    setArticles(response.articles);
    setLoading(false);
  };

  useEffect(() => {
    let cancelled = false;
    api.admin.getBlogArticles()
      .then((response) => {
        if (!cancelled) {
          setArticles(response.articles);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleParse = async () => {
    if (!parseUrl.trim()) return;
    setParsing(true);
    try {
      const parsed = await api.admin.parseBlogUrl(parseUrl.trim());
      setForm({
        ...emptyForm,
        title: parsed.title,
        slug: parsed.slug,
        excerpt: parsed.excerpt,
        contentHtml: parsed.contentHtml ?? '',
        coverImageUrl: parsed.coverImageUrl ?? '',
        category: parsed.category,
        tagsText: parsed.tags.join(', '),
        sourceUrl: parsed.sourceUrl,
        sourceName: parsed.sourceName,
      });
    } catch {
      alert('Не удалось разобрать страницу');
    } finally {
      setParsing(false);
    }
  };

  const handleEdit = async (article: BlogArticle) => {
    try {
      const detail = await api.admin.getBlogArticle(article.id);
      setForm(toForm(detail));
    } catch {
      setForm(toForm(article));
    }
  };

  const handleSave = async () => {
    if (!form.title.trim() || !form.excerpt.trim()) {
      alert('Заполните заголовок и краткое описание');
      return;
    }

    setSaving(true);
    try {
      if (form.id) {
        await api.admin.updateBlogArticle(form.id, toPayload(form));
      } else {
        await api.admin.createBlogArticle(toPayload(form));
      }
      setForm(emptyForm);
      await loadArticles();
    } catch {
      alert('Ошибка сохранения статьи');
    } finally {
      setSaving(false);
    }
  };

  const handlePublishToggle = async (article: BlogArticle) => {
    try {
      if (article.isPublished) {
        await api.admin.unpublishBlogArticle(article.id);
      } else {
        await api.admin.publishBlogArticle(article.id);
      }
      await loadArticles();
    } catch {
      alert('Не удалось изменить статус');
    }
  };

  const handleDelete = async (article: BlogArticle) => {
    if (!confirm(`Удалить статью «${article.title}»?`)) return;
    try {
      await api.admin.deleteBlogArticle(article.id);
      setArticles((prev) => prev.filter((item) => item.id !== article.id));
      if (form.id === article.id) setForm(emptyForm);
    } catch {
      alert('Не удалось удалить статью');
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
        <div className="rounded-2xl border border-sage/30 bg-white p-6">
          <div className="mb-5 flex items-start justify-between gap-4">
            <div>
              <h2 className="font-heading text-lg font-bold text-charcoal">Статьи блога</h2>
              <p className="mt-1 text-sm text-warm-gray">Публикации, черновики и импортированные материалы.</p>
            </div>
            <Button size="sm" variant="outline" onClick={() => setForm(emptyForm)}>
              <Plus size={15} />
              Новая
            </Button>
          </div>

          {loading ? (
            <div className="flex items-center justify-center gap-2 py-16 text-sm text-warm-gray">
              <Loader2 size={16} className="animate-spin" />
              Загрузка
            </div>
          ) : articles.length === 0 ? (
            <div className="rounded-xl border border-dashed border-sage/30 p-10 text-center text-sm text-warm-gray">
              Статей пока нет
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-cream/60">
                  <tr>
                    <th className="p-3 text-left font-medium text-warm-gray">Материал</th>
                    <th className="p-3 text-left font-medium text-warm-gray">Категория</th>
                    <th className="p-3 text-left font-medium text-warm-gray">Статус</th>
                    <th className="p-3 text-left font-medium text-warm-gray">Действия</th>
                  </tr>
                </thead>
                <tbody>
                  {articles.map((article) => (
                    <tr key={article.id} className="border-t border-sage/10">
                      <td className="p-3 align-top">
                        <div className="flex items-center gap-3">
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-offwhite">
                            {article.coverImageUrl ? (
                              <img src={article.coverImageUrl} alt="" className="h-full w-full object-cover" />
                            ) : (
                              <FileText size={18} className="text-warm-gray" />
                            )}
                          </div>
                          <div>
                            <div className="font-medium text-charcoal">{article.title}</div>
                            <div className="mt-1 max-w-lg truncate text-xs text-warm-gray">/{article.slug}</div>
                          </div>
                        </div>
                      </td>
                      <td className="p-3 align-top text-warm-gray">{categoryLabel(article.category)}</td>
                      <td className="p-3 align-top">
                        <span className={`rounded-full px-2.5 py-1 text-xs ${article.isPublished ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
                          {article.isPublished ? 'Опубликована' : 'Черновик'}
                        </span>
                      </td>
                      <td className="p-3 align-top">
                        <div className="flex flex-wrap gap-2">
                          {article.isPublished && (
                            <Link to={`/blog/${article.slug}`} className="rounded-lg border border-sage/20 p-2 text-warm-gray hover:text-charcoal" title="Открыть">
                              <Globe2 size={15} />
                            </Link>
                          )}
                          <button onClick={() => handleEdit(article)} className="rounded-lg border border-sage/20 p-2 text-warm-gray hover:text-charcoal" title="Редактировать">
                            <Pencil size={15} />
                          </button>
                          <button onClick={() => handlePublishToggle(article)} className="rounded-lg border border-sage/20 px-3 py-2 text-xs text-warm-gray hover:text-charcoal">
                            {article.isPublished ? 'Снять' : 'Опубликовать'}
                          </button>
                          <button onClick={() => handleDelete(article)} className="rounded-lg border border-red-100 p-2 text-red-500 hover:bg-red-50" title="Удалить">
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="rounded-2xl border border-sage/30 bg-white p-6">
            <h3 className="mb-3 font-heading text-sm font-bold uppercase tracking-wider text-charcoal">Парсинг статьи</h3>
            <div className="flex gap-2">
              <input
                value={parseUrl}
                onChange={(event) => setParseUrl(event.target.value)}
                placeholder="https://..."
                className={inputCls}
              />
              <Button size="sm" onClick={handleParse} disabled={parsing}>
                {parsing ? <Loader2 size={15} className="animate-spin" /> : 'Парсить'}
              </Button>
            </div>
          </div>

          <div className="rounded-2xl border border-sage/30 bg-white p-6">
            <h3 className="mb-4 font-heading text-sm font-bold uppercase tracking-wider text-charcoal">
              {form.id ? 'Редактирование' : 'Новая статья'}
            </h3>

            <div className="space-y-4">
              <div>
                <label className={labelCls}>Заголовок</label>
                <input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Slug</label>
                <input value={form.slug} onChange={(event) => setForm({ ...form, slug: event.target.value })} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Краткое описание</label>
                <textarea value={form.excerpt} onChange={(event) => setForm({ ...form, excerpt: event.target.value })} rows={3} className={`${inputCls} resize-none`} />
              </div>
              <div>
                <label className={labelCls}>HTML статьи</label>
                <textarea value={form.contentHtml} onChange={(event) => setForm({ ...form, contentHtml: event.target.value })} rows={8} className={`${inputCls} resize-y font-mono text-xs`} />
              </div>
              <div>
                <label className={labelCls}>Обложка</label>
                <input value={form.coverImageUrl} onChange={(event) => setForm({ ...form, coverImageUrl: event.target.value })} className={inputCls} />
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelCls}>Категория</label>
                  <select value={form.category} onChange={(event) => setForm({ ...form, category: Number(event.target.value) as BlogCategoryValue })} className={inputCls}>
                    <option value={BlogArticleCategory.Experts}>Эксперты</option>
                    <option value={BlogArticleCategory.UsefulMaterials}>Полезные материалы</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Статус</label>
                  <select value={form.isPublished ? '1' : '0'} onChange={(event) => setForm({ ...form, isPublished: event.target.value === '1' })} className={inputCls}>
                    <option value="0">Черновик</option>
                    <option value="1">Опубликовать</option>
                  </select>
                </div>
              </div>
              <div>
                <label className={labelCls}>Теги через запятую</label>
                <input value={form.tagsText} onChange={(event) => setForm({ ...form, tagsText: event.target.value })} className={inputCls} />
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelCls}>URL источника</label>
                  <input value={form.sourceUrl} onChange={(event) => setForm({ ...form, sourceUrl: event.target.value })} className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Источник</label>
                  <input value={form.sourceName} onChange={(event) => setForm({ ...form, sourceName: event.target.value })} className={inputCls} />
                </div>
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <Button size="sm" onClick={handleSave} disabled={saving}>
                  {saving ? 'Сохранение...' : 'Сохранить'}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setForm(emptyForm)}>
                  Очистить
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
