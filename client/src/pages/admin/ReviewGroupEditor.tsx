import { useState } from 'react';
import { api } from '../../services/api';
import type { Review, ReviewProductGroup } from '../../types';

export function ReviewGroupEditor({ review, onSaved }: { review: Review; onSaved: (keys: string[]) => void }) {
  const [open, setOpen] = useState(false);
  const [groups, setGroups] = useState<ReviewProductGroup[]>([]);
  const [keys, setKeys] = useState(review.productGroupKeys ?? []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const edit = async () => {
    setBusy(true); setError('');
    try { setGroups(await api.reviews.getGroups()); setKeys(review.productGroupKeys ?? []); setOpen(true); }
    catch { setError('Не удалось загрузить продукты'); }
    finally { setBusy(false); }
  };
  const save = async () => {
    setBusy(true); setError('');
    try { await api.admin.updateReviewGroups(review.id, keys); onSaved(keys); setOpen(false); }
    catch { setError('Не удалось сохранить продукты'); }
    finally { setBusy(false); }
  };
  return <div className="min-w-40 text-sm">
    {!open ? <button disabled={busy} onClick={() => void edit()} className="text-forest underline">{review.productGroupKeys?.length ? `Продукты: ${review.productGroupKeys.length} — изменить` : 'Выбрать продукты'}</button> : <div className="space-y-2">
      {groups.map(group => <label className="flex items-start gap-2" key={group.key}><input type="checkbox" checked={keys.includes(group.key)} onChange={e => setKeys(e.target.checked ? [...keys, group.key] : keys.filter(key => key !== group.key))} />{group.name}</label>)}
      <button disabled={busy} onClick={() => void save()} className="mr-3 text-forest underline">Сохранить</button><button disabled={busy} onClick={() => setOpen(false)} className="underline">Отмена</button>
    </div>}
    {error && <p role="alert" className="mt-2 text-red-700">{error}</p>}
  </div>;
}
