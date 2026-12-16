import { useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  Code2,
  Eye,
  FileText,
  Globe2,
  ImagePlus,
  Loader2,
  Pencil,
  Plus,
  Save,
  Sparkles,
  Trash2,
  Upload,
  Video,
  Wand2,
  X,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { api } from '../../services/api';
import { BlogArticleCategory } from '../../types';
import { optimizeBannerImage, type ImageSizeLimit } from '../../services/imageOptimization';
import type { BlogArticle, BlogArticleDetail, BlogArticleCategory as BlogCategoryValue, UpsertBlogArticleData } from '../../types';

interface BlogFormState {
  id?: number;
  title: string;
  slug: string;
  excerpt: string;
  contentHtml: string;
  coverImageUrl: string;
  category: BlogCategoryValue;
  subcategory: string;
  videoUrl: string;
  tagsText: string;
  sourceUrl: string;
  sourceName: string;
  isPublished: boolean;
}

interface ParsePreset {
  id: string;
  label: string;
  hint: string;
  category: BlogCategoryValue;
  subcategory: string;
  tags: string[];
  placeholder: string;
}

const emptyForm: BlogFormState = {
  title: '',
  slug: '',
  excerpt: '',
  contentHtml: '',
  coverImageUrl: '',
  category: BlogArticleCategory.UsefulMaterials,
  subcategory: 'Статьи и публикации',
  videoUrl: '',
  tagsText: '',
  sourceUrl: '',
  sourceName: '',
  isPublished: false,
};

const parsePresets: ParsePreset[] = [
  {
    id: 'nfo-article',
    label: 'NFO: статья',
    hint: 'Обычная статья или публикация',
    category: BlogArticleCategory.UsefulMaterials,
    subcategory: 'Статьи и публикации',
    tags: ['NFO', 'Статья'],
    placeholder: 'https://nfo.ru/blog/stati-i-publikacii/...',
  },
  {
    id: 'nfo-news',
    label: 'NFO: новости',
    hint: 'Новость, мероприятие, участие в конгрессе',
    category: BlogArticleCategory.UsefulMaterials,
    subcategory: 'Новости',
    tags: ['NFO', 'Новости'],
    placeholder: 'https://nfo.ru/blog/novosti/...',
  },
  {
    id: 'nfo-opinion',
    label: 'NFO: эксперт',
    hint: 'Мнение, интервью или обзор эксперта',
    category: BlogArticleCategory.Experts,
    subcategory: 'Мнения',
    tags: ['Эксперт', 'Мнение'],
    placeholder: 'https://nfo.ru/blog/opinions/...',
  },
  {
    id: 'nfo-clinical',
    label: 'Для врачей: клиника',
    hint: 'Клинический материал или исследование',
    category: BlogArticleCategory.Doctors,
    subcategory: 'Клинические материалы',
    tags: ['Для врачей', 'Клинические материалы'],
    placeholder: 'https://nfo.ru/blog/stati-i-publikacii/rol-polinenasyshchennykh-zhirnykh-kislot-v-praktike-vracha/',
  },
  {
    id: 'nfo-video',
    label: 'Для врачей: видео',
    hint: 'Видео NFO, лекция или экспертный ролик',
    category: BlogArticleCategory.Doctors,
    subcategory: 'Видео',
    tags: ['Для врачей', 'Видео'],
    placeholder: 'https://nfo.ru/blog/video/...',
  },
  {
    id: 'custom',
    label: 'Свой URL',
    hint: 'Любой источник, тип можно поправить ниже',
    category: BlogArticleCategory.UsefulMaterials,
    subcategory: '',
    tags: [],
    placeholder: 'https://...',
  },
];

const inputCls = 'w-full rounded-xl border border-sage/40 bg-offwhite px-4 py-2.5 text-sm focus:outline-none focus:border-forest';
const labelCls = 'mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.16em] text-warm-gray';

const categoryLabels: Record<BlogCategoryValue, string> = {
  [BlogArticleCategory.Experts]: 'Эксперты',
  [BlogArticleCategory.UsefulMaterials]: 'Полезные материалы',
  [BlogArticleCategory.Doctors]: 'Для врачей',
};

/** Where a saved article shows up on the site; the doctors section splits into tabs. */
function placementHint(category: BlogCategoryValue, subcategory: string, videoUrl: string): string {
  if (category !== BlogArticleCategory.Doctors) return `Блог → «${categoryLabels[category]}»`;
  const sub = subcategory.toLowerCase();
  const isLecture = Boolean(videoUrl) || sub.includes('лекц') || sub.includes('видео');
  return `Для врачей → вкладка «${isLecture ? 'Лекции' : 'Исследования'}»`;
}

interface ImageUploadFieldProps {
  label: string;
  /** Current image url ('' when empty). */
  value: string;
  onChange: (url: string) => void;
  hint?: string;
  urlPlaceholder?: string;
  optimizeForWeb?: ImageSizeLimit;
}

/** Shared picture field for the admin panel: upload a file from the computer,
 *  with the manual url input kept as a secondary fallback.
 *  Reused by the product form in AdminPage. */
export function ImageUploadField({
  label,
  value,
  onChange,
  hint = 'Выберите файл на компьютере или телефоне — JPG, PNG или WEBP, до 8 МБ.',
  urlPlaceholder = '/products/photo.jpg или https://...',
  optimizeForWeb,
}: ImageUploadFieldProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const openPicker = () => fileInputRef.current?.click();

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const file = input.files?.[0];
    // Reset the input so picking the very same file again still fires onChange.
    input.value = '';
    if (!file) return;

    setUploading(true);
    setError(null);
    try {
      const upload = optimizeForWeb ? await optimizeBannerImage(file, optimizeForWeb) : file;
      const { url } = await api.admin.uploadImage(upload);
      onChange(url);
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : 'Не удалось загрузить фото. Попробуйте ещё раз.');
    } finally {
      setUploading(false);
    }
  };

  const optimizeCurrentImage = async () => {
    if (!optimizeForWeb || !value.startsWith('/products/')) return;
    setUploading(true);
    setError(null);
    try {
      const response = await fetch(value, { cache: 'reload' });
      if (!response.ok) throw new Error('Не удалось загрузить текущее изображение.');
      const source = await response.blob();
      const fileName = decodeURIComponent(value.split('/').pop() || 'promo-banner.png');
      const file = new File([source], fileName, { type: source.type || 'image/png' });
      const optimized = await optimizeBannerImage(file, optimizeForWeb);
      if (optimized.size >= file.size) {
        throw new Error('Изображение уже оптимально — уменьшить его без потери качества не удалось.');
      }
      const { url } = await api.admin.uploadImage(optimized);
      onChange(url);
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : 'Не удалось оптимизировать изображение.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <span className={labelCls}>{label}</span>
      <div className="flex items-start gap-4">
        <button
          type="button"
          onClick={openPicker}
          disabled={uploading}
          title="Выбрать фото на компьютере"
          className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-dashed border-sage/40 bg-white transition-colors hover:border-forest disabled:cursor-not-allowed"
        >
          {uploading ? (
            <Loader2 size={20} className="animate-spin text-warm-gray" />
          ) : value ? (
            <img src={value} alt="" className="h-full w-full object-contain p-1.5" />
          ) : (
            <span className="flex flex-col items-center gap-1 text-warm-gray">
              <ImagePlus size={20} />
              <span className="text-[11px]">Нет фото</span>
            </span>
          )}
        </button>

        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-3">
            <Button size="sm" variant="outline" type="button" onClick={openPicker} disabled={uploading}>
              {uploading ? <Loader2 size={15} className="animate-spin" /> : <Upload size={15} />}
              {uploading ? 'Обработка…' : optimizeForWeb ? 'Загрузить и сжать' : 'Загрузить фото'}
            </Button>
            {optimizeForWeb && value.startsWith('/products/') && !uploading && (
              <Button size="sm" variant="outline" type="button" onClick={() => void optimizeCurrentImage()}>
                <Sparkles size={15} />
                Сжать текущее
              </Button>
            )}
            {value && !uploading && (
              <button
                type="button"
                onClick={() => { onChange(''); setError(null); }}
                className="text-xs text-warm-gray underline hover:text-charcoal"
              >
                Убрать фото
              </button>
            )}
          </div>

          <p className="text-xs text-warm-gray">{hint}</p>
          {error && <p className="text-xs font-medium text-red-500">{error}</p>}

          <div className="pt-1">
            <span className="mb-1 block text-[11px] text-warm-gray">или вставьте ссылку на фото</span>
            <input
              value={value}
              onChange={(event) => onChange(event.target.value)}
              placeholder={urlPlaceholder}
              className="w-full rounded-lg border border-sage/30 bg-offwhite px-3 py-1.5 text-xs focus:border-forest focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* accept повторяет allow-list сервера (jpg/png/webp) — иначе пользователь
          выберет GIF/SVG и получит 400 вместо того, чтобы не увидеть файл в диалоге. */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={handleFileChange}
      />
    </div>
  );
}

function toForm(article: BlogArticleDetail): BlogFormState {
  return {
    id: article.id,
    title: article.title,
    slug: article.slug,
    excerpt: article.excerpt,
    contentHtml: article.contentHtml ?? '',
    coverImageUrl: article.coverImageUrl ?? '',
    category: article.category,
    subcategory: article.subcategory ?? '',
    videoUrl: article.videoUrl ?? '',
    tagsText: article.tags.join(', '),
    sourceUrl: article.sourceUrl ?? '',
    sourceName: article.sourceName ?? '',
    isPublished: article.isPublished,
  };
}

function escapeHtml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function normalizeContentHtml(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (/<[a-z][\s\S]*>/i.test(trimmed)) return trimmed;

  return trimmed
    .split(/\n{2,}/)
    .map((block) => `<p>${escapeHtml(block.trim()).replace(/\n/g, '<br>')}</p>`)
    .join('');
}

function toPayload(form: BlogFormState): UpsertBlogArticleData {
  return {
    title: form.title,
    slug: form.slug || undefined,
    excerpt: form.excerpt,
    contentHtml: normalizeContentHtml(form.contentHtml),
    coverImageUrl: form.coverImageUrl || null,
    category: form.category,
    subcategory: form.subcategory || null,
    videoUrl: form.videoUrl || null,
    tags: form.tagsText.split(',').map((tag) => tag.trim()).filter(Boolean),
    sourceUrl: form.sourceUrl || null,
    sourceName: form.sourceName || null,
    isPublished: form.isPublished,
  };
}

function mergeTags(...groups: Array<string[] | string | undefined | null>) {
  return groups
    .flatMap((group) => Array.isArray(group) ? group : group ? [group] : [])
    .map((tag) => tag.trim())
    .filter(Boolean)
    .filter((tag, index, list) => list.findIndex((item) => item.toLowerCase() === tag.toLowerCase()) === index);
}

function formatDate(value: string | null) {
  if (!value) return 'Без даты';
  return new Date(value).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export function AdminBlogPanel() {
  const [articles, setArticles] = useState<BlogArticle[]>([]);
  const [form, setForm] = useState<BlogFormState>(emptyForm);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editorPreview, setEditorPreview] = useState(false);
  const [parseUrl, setParseUrl] = useState('');
  const [parsePresetId, setParsePresetId] = useState(parsePresets[0].id);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const editorRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const parsePreset = useMemo(
    () => parsePresets.find((preset) => preset.id === parsePresetId) ?? parsePresets[0],
    [parsePresetId],
  );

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

  const scrollToEditor = () => {
    window.setTimeout(() => editorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 30);
  };

  const openEditor = (nextForm: BlogFormState, message?: string) => {
    setForm(nextForm);
    setEditorOpen(true);
    setEditorPreview(false);
    setFeedback(message ?? null);
    scrollToEditor();
  };

  const handleNewArticle = () => {
    openEditor({
      ...emptyForm,
      category: parsePreset.category,
      subcategory: parsePreset.subcategory,
      tagsText: parsePreset.tags.join(', '),
    }, 'Открыта новая статья. Можно писать вручную или сначала заполнить через парсинг.');
  };

  const handlePresetChange = (presetId: string) => {
    const preset = parsePresets.find((item) => item.id === presetId) ?? parsePresets[0];
    setParsePresetId(preset.id);
    if (!editorOpen || form.id) return;
    setForm((prev) => ({
      ...prev,
      category: preset.category,
      subcategory: preset.subcategory,
      tagsText: mergeTags(prev.tagsText.split(','), preset.tags).join(', '),
    }));
  };

  const handleParse = async (saveDraft = false) => {
    if (!parseUrl.trim()) {
      setFeedback('Вставь URL материала, который нужно разобрать.');
      return;
    }

    setParsing(true);
    setFeedback(null);
    try {
      const parsed = await api.admin.parseBlogUrl({
        url: parseUrl.trim(),
        category: parsePreset.category,
        subcategory: parsePreset.subcategory || null,
        tags: parsePreset.tags,
      });

      const nextForm: BlogFormState = {
        ...emptyForm,
        title: parsed.title,
        slug: parsed.slug,
        excerpt: parsed.excerpt,
        contentHtml: parsed.contentHtml ?? '',
        coverImageUrl: parsed.coverImageUrl ?? '',
        category: parsed.category,
        subcategory: parsed.subcategory ?? parsePreset.subcategory,
        videoUrl: parsed.videoUrl ?? '',
        tagsText: mergeTags(parsed.tags, parsePreset.tags).join(', '),
        sourceUrl: parsed.sourceUrl,
        sourceName: parsed.sourceName,
        isPublished: false,
      };

      if (saveDraft) {
        await api.admin.createBlogArticle(toPayload(nextForm));
        setParseUrl('');
        setFeedback('Черновик создан. Открой его из списка, чтобы поправить текст и обложку.');
        await loadArticles();
        return;
      }

      openEditor(nextForm, 'Материал разобран в форму. Проверь заголовок, обложку, текст и сохрани.');
    } catch {
      setFeedback('Не удалось разобрать страницу. Проверь URL или выбери другой тип парсинга.');
    } finally {
      setParsing(false);
    }
  };

  const handleEdit = async (article: BlogArticle) => {
    setFeedback(null);
    try {
      const detail = await api.admin.getBlogArticle(article.id);
      openEditor(toForm(detail), `Редактирование: ${article.title}`);
    } catch {
      setFeedback('Не удалось загрузить полный текст статьи. Нажмите «Редактировать» ещё раз, чтобы повторить загрузку.');
    }
  };

  const handleSave = async () => {
    if (!form.title.trim() || !form.excerpt.trim()) {
      setFeedback('Заполни заголовок и короткое описание.');
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      const saved = form.id
        ? await api.admin.updateBlogArticle(form.id, toPayload(form))
        : await api.admin.createBlogArticle(toPayload(form));

      await loadArticles();
      openEditor(toForm(saved), form.id ? 'Статья обновлена.' : 'Статья создана. Ее можно еще поправить или открыть на сайте.');
    } catch {
      setFeedback('Ошибка сохранения. Проверь обязательные поля и попробуй еще раз.');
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
      if (form.id === article.id) setForm({ ...form, isPublished: !article.isPublished });
    } catch {
      setFeedback('Не удалось изменить статус публикации.');
    }
  };

  const handleDelete = async (article: BlogArticle) => {
    if (!confirm(`Удалить статью «${article.title}»?`)) return;
    try {
      await api.admin.deleteBlogArticle(article.id);
      setArticles((prev) => prev.filter((item) => item.id !== article.id));
      if (form.id === article.id) {
        setEditorOpen(false);
        setForm(emptyForm);
      }
    } catch {
      setFeedback('Не удалось удалить статью.');
    }
  };

  const appendSnippet = (snippet: string) => {
    const current = form.contentHtml;
    const next = current.trim().length > 0 ? `${current}\n\n${snippet}` : snippet;
    setForm({ ...form, contentHtml: next });
    window.setTimeout(() => textareaRef.current?.focus(), 0);
  };

  const previewHtml = normalizeContentHtml(form.contentHtml) ?? '<p>Текст статьи появится здесь.</p>';

  return (
    <div className="space-y-6">
      {feedback && (
        <div className="rounded-2xl border border-sage/30 bg-cream/70 px-5 py-4 text-sm text-charcoal">
          {feedback}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_430px]">
        <div className="rounded-2xl border border-sage/30 bg-white p-6">
          <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <h2 className="font-heading text-lg font-bold text-charcoal">Статьи блога</h2>
              <p className="mt-1 text-sm text-warm-gray">Создание, правка, публикация и материалы для врачей.</p>
            </div>
            <Button size="sm" onClick={handleNewArticle}>
              <Plus size={15} />
              Новая статья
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
                    <th className="p-3 text-left font-medium text-warm-gray">Раздел</th>
                    <th className="p-3 text-left font-medium text-warm-gray">Статус</th>
                    <th className="p-3 text-left font-medium text-warm-gray">Действия</th>
                  </tr>
                </thead>
                <tbody>
                  {articles.map((article) => (
                    <tr key={article.id} className={`border-t border-sage/10 ${form.id === article.id ? 'bg-cream/40' : ''}`}>
                      <td className="p-3 align-top">
                        <div className="flex items-center gap-3">
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-offwhite">
                            {article.coverImageUrl ? (
                              <img src={article.coverImageUrl} alt="" className="h-full w-full object-cover" />
                            ) : article.videoUrl ? (
                              <Video size={18} className="text-warm-gray" />
                            ) : (
                              <FileText size={18} className="text-warm-gray" />
                            )}
                          </div>
                          <div>
                            <div className="font-medium text-charcoal">{article.title}</div>
                            <div className="mt-1 max-w-lg truncate text-xs text-warm-gray">
                              /{article.slug} · {formatDate(article.publishedAt ?? article.createdAt)}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="p-3 align-top text-warm-gray">
                        <div>{categoryLabels[article.category]}</div>
                        {article.subcategory && <div className="mt-1 text-xs text-warm-gray/80">{article.subcategory}</div>}
                        {article.category === BlogArticleCategory.Doctors && (
                          <div className="mt-1 text-xs text-warm-gray/60">
                            {placementHint(article.category, article.subcategory ?? '', article.videoUrl ?? '')}
                          </div>
                        )}
                      </td>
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
            <div className="mb-4 flex items-start gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cream text-forest">
                <Wand2 size={17} />
              </div>
              <div>
                <h3 className="font-heading text-sm font-bold uppercase tracking-wider text-charcoal">Парсинг</h3>
                <p className="mt-1 text-xs leading-relaxed text-warm-gray">Сначала выбери, что парсим, потом вставь URL. Материал попадет в форму или сразу в черновики.</p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className={labelCls}>Что парсим</label>
                <select value={parsePresetId} onChange={(event) => handlePresetChange(event.target.value)} className={inputCls}>
                  {parsePresets.map((preset) => (
                    <option key={preset.id} value={preset.id}>{preset.label}</option>
                  ))}
                </select>
                <div className="mt-2 text-xs text-warm-gray">{parsePreset.hint}</div>
              </div>
              <div>
                <label className={labelCls}>URL материала</label>
                <input
                  value={parseUrl}
                  onChange={(event) => setParseUrl(event.target.value)}
                  placeholder={parsePreset.placeholder}
                  className={inputCls}
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" onClick={() => handleParse(false)} disabled={parsing}>
                  {parsing ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={15} />}
                  Разобрать в форму
                </Button>
                <Button size="sm" variant="outline" onClick={() => handleParse(true)} disabled={parsing}>
                  В черновик
                </Button>
              </div>
            </div>
          </div>

          {!editorOpen && (
            <div className="rounded-2xl border border-dashed border-sage/30 bg-white p-8 text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-offwhite text-warm-gray">
                <FileText size={20} />
              </div>
              <div className="font-heading text-base font-bold text-charcoal">Редактор закрыт</div>
              <p className="mt-2 text-sm text-warm-gray">Нажми «Новая статья», «Редактировать» или разбери URL в форму.</p>
            </div>
          )}
        </div>
      </div>

      {editorOpen && (
        <div ref={editorRef} className="rounded-2xl border border-sage/30 bg-white p-6">
          <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <h3 className="font-heading text-lg font-bold text-charcoal">
                {form.id ? 'Редактирование статьи' : 'Новая статья'}
              </h3>
              <p className="mt-1 text-sm text-warm-gray">Можно писать обычным текстом: при сохранении абзацы превратятся в HTML.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" onClick={() => setEditorPreview(!editorPreview)}>
                {editorPreview ? <Code2 size={15} /> : <Eye size={15} />}
                {editorPreview ? 'Редактировать' : 'Превью'}
              </Button>
              <Button size="sm" onClick={handleSave} disabled={saving}>
                {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
                {saving ? 'Сохраняю' : 'Сохранить'}
              </Button>
              <button onClick={() => setEditorOpen(false)} className="rounded-lg border border-sage/20 p-2 text-warm-gray hover:text-charcoal" title="Закрыть редактор">
                <X size={17} />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div className="space-y-4">
              <div>
                <label className={labelCls}>Заголовок</label>
                <input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} className={inputCls} />
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelCls}>Slug</label>
                  <input value={form.slug} onChange={(event) => setForm({ ...form, slug: event.target.value })} className={inputCls} />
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
                <label className={labelCls}>Короткое описание</label>
                <textarea value={form.excerpt} onChange={(event) => setForm({ ...form, excerpt: event.target.value })} rows={3} className={`${inputCls} resize-none`} />
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelCls}>Раздел</label>
                  <select value={form.category} onChange={(event) => setForm({ ...form, category: Number(event.target.value) as BlogCategoryValue })} className={inputCls}>
                    <option value={BlogArticleCategory.Experts}>Эксперты</option>
                    <option value={BlogArticleCategory.UsefulMaterials}>Полезные материалы</option>
                    <option value={BlogArticleCategory.Doctors}>Для врачей</option>
                  </select>
                  <p className="mt-1.5 text-xs text-warm-gray/80">
                    На сайте появится: {placementHint(form.category, form.subcategory, form.videoUrl)}
                  </p>
                </div>
                <div>
                  <label className={labelCls}>Подкатегория</label>
                  <input value={form.subcategory} onChange={(event) => setForm({ ...form, subcategory: event.target.value })} placeholder="Видео, Новости, Мнения..." className={inputCls} />
                </div>
              </div>
              <div>
                <label className={labelCls}>Теги через запятую</label>
                <input value={form.tagsText} onChange={(event) => setForm({ ...form, tagsText: event.target.value })} className={inputCls} />
              </div>
            </div>

            <div className="space-y-4">
              <ImageUploadField
                label="Обложка статьи"
                value={form.coverImageUrl}
                onChange={(url) => setForm({ ...form, coverImageUrl: url })}
                hint="Картинка в списке статей и вверху страницы. Выберите файл на компьютере."
                urlPlaceholder="/products/chaga.jpg или https://..."
              />
              <div>
                <label className={labelCls}>Видео URL</label>
                <input value={form.videoUrl} onChange={(event) => setForm({ ...form, videoUrl: event.target.value })} placeholder="YouTube/Rutube/VK embed или ссылка на источник" className={inputCls} />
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
              <div className="rounded-xl border border-sage/20 bg-offwhite p-4">
                <div className="mb-3 text-xs font-semibold text-warm-gray">Быстрые вставки</div>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" onClick={() => appendSnippet('<h2>Подзаголовок</h2>')}>H2</Button>
                  <Button size="sm" variant="outline" onClick={() => appendSnippet('<p>Новый абзац.</p>')}>P</Button>
                  <Button size="sm" variant="outline" onClick={() => appendSnippet('<blockquote>Важная мысль или цитата.</blockquote>')}>Цитата</Button>
                  <Button size="sm" variant="outline" onClick={() => appendSnippet('<ul><li>Пункт списка</li><li>Пункт списка</li></ul>')}>Список</Button>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-5">
            <label className={labelCls}>Текст статьи</label>
            {editorPreview ? (
              <div className="article-content min-h-[340px] rounded-xl border border-sage/30 bg-offwhite p-6" dangerouslySetInnerHTML={{ __html: previewHtml }} />
            ) : (
              <textarea
                ref={textareaRef}
                value={form.contentHtml}
                onChange={(event) => setForm({ ...form, contentHtml: event.target.value })}
                rows={14}
                className={`${inputCls} resize-y font-mono text-xs`}
                placeholder="Пиши обычным текстом или HTML. Пустая строка станет новым абзацем."
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
