import { useId } from 'react';
import type { Dispatch } from 'react';
import type { DeliveryAction, DeliveryState } from '../../checkout/deliveryState';

export function CdekCityInput({ delivery, dispatch, className, required = false }: {
  delivery: DeliveryState; dispatch: Dispatch<DeliveryAction>; className: string; required?: boolean;
}) {
  const id = useId();
  const { city, selectedCity, cities, searchingCities, citySearchError } = delivery;
  return <>
    <label htmlFor={id} className="block text-[12px] font-semibold text-charcoal mb-1">Город{required ? ' *' : ''}</label>
    <input id={id} type="text" required={required} value={city} autoComplete="off" aria-describedby={`${id}-status`}
      onChange={e => dispatch({ type: 'cityChanged', city: e.target.value })} className={className} placeholder="Введите город и выберите из списка" />
    <div id={`${id}-status`} role="status" className="text-[13px] text-warm-gray mt-2">
      {selectedCity ? `Выбран город: ${[selectedCity.city, selectedCity.region, selectedCity.subRegion].filter(Boolean).join(', ')}`
        : searchingCities ? 'Поиск городов СДЭК...'
        : citySearchError ? 'Не удалось загрузить города СДЭК. Измените название, чтобы повторить поиск.'
        : city.trim().length >= 2 ? cities.length ? 'Выберите город с нужным регионом:' : 'Город СДЭК не найден. Уточните название.' : 'Введите минимум 2 символа.'}
    </div>
    {cities.length > 0 && <ul data-lenis-prevent aria-label="Города СДЭК" className="mt-2 border border-border rounded-[12px] max-h-60 overflow-y-auto overscroll-y-contain">
      {cities.map(match => <li key={match.code}>
        <button type="button" onClick={() => dispatch({ type: 'citySelected', city: match })}
          className="w-full text-left px-4 py-3 text-[14px] break-words hover:bg-primary/5 focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset">
          <span className="block font-medium">{match.city}</span>
          <span className="text-[12px] text-warm-gray">{[match.region, match.subRegion].filter(Boolean).join(', ')}</span>
        </button>
      </li>)}
    </ul>}
  </>;
}
