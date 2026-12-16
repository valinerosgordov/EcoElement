import { useEffect, useRef, useState } from 'react';
import type { DeliveryPoint } from '../../types';

interface YandexPlacemark {
  events: { add: (event: string, handler: () => void) => void };
}

interface YandexMapInstance {
  geoObjects: { add: (object: YandexPlacemark) => void; removeAll: () => void };
  setCenter: (center: [number, number], zoom?: number, options?: { duration?: number }) => void;
  setBounds: (bounds: [[number, number], [number, number]], options?: { checkZoomRange?: boolean; zoomMargin?: number }) => void;
  destroy: () => void;
}

interface YandexMapsApi {
  ready: (callback: () => void) => void;
  Map: new (element: HTMLElement, state: { center: [number, number]; zoom: number; controls: string[] }) => YandexMapInstance;
  Placemark: new (
    coordinates: [number, number],
    properties: { balloonContentHeader: string; balloonContentBody: string },
    options: { preset: string },
  ) => YandexPlacemark;
}

declare global {
  interface Window {
    ymaps?: YandexMapsApi;
  }
}

let yandexMapsPromise: Promise<YandexMapsApi> | null = null;

function loadYandexMaps(apiKey: string): Promise<YandexMapsApi> {
  if (window.ymaps) {
    return new Promise((resolve) => window.ymaps?.ready(() => window.ymaps && resolve(window.ymaps)));
  }
  if (yandexMapsPromise) return yandexMapsPromise;

  yandexMapsPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = `https://api-maps.yandex.ru/2.1/?apikey=${encodeURIComponent(apiKey)}&lang=ru_RU`;
    script.async = true;
    script.onload = () => {
      if (!window.ymaps) {
        reject(new Error('Yandex Maps API did not initialize'));
        yandexMapsPromise = null;
        return;
      }
      window.ymaps.ready(() => window.ymaps && resolve(window.ymaps));
    };
    script.onerror = () => {
      yandexMapsPromise = null;
      reject(new Error('Yandex Maps API failed to load'));
    };
    document.head.appendChild(script);
  });
  return yandexMapsPromise;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character] ?? character);
}

function hasCoordinates(point: DeliveryPoint): point is DeliveryPoint & { latitude: number; longitude: number } {
  return typeof point.latitude === 'number' && Number.isFinite(point.latitude)
    && typeof point.longitude === 'number' && Number.isFinite(point.longitude);
}

export function PickupPointMap({
  points,
  selectedPoint,
  provider,
  onSelect,
}: {
  points: DeliveryPoint[];
  selectedPoint: DeliveryPoint | null;
  provider: 'СДЭК' | 'Яндекс';
  onSelect: (point: DeliveryPoint) => void;
}) {
  const mapElement = useRef<HTMLDivElement>(null);
  const map = useRef<YandexMapInstance | null>(null);
  const mapsApi = useRef<YandexMapsApi | null>(null);
  const onSelectRef = useRef(onSelect);
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const apiKey = import.meta.env.VITE_YANDEX_MAPS_API_KEY?.trim();
  const displayStatus = apiKey ? status : 'missing-key';

  useEffect(() => { onSelectRef.current = onSelect; }, [onSelect]);

  useEffect(() => {
    if (!apiKey) return;

    let cancelled = false;
    loadYandexMaps(apiKey)
      .then((api) => {
        if (cancelled || !mapElement.current) return;
        mapsApi.current = api;
        map.current = new api.Map(mapElement.current, {
          center: [55.751244, 37.618423],
          zoom: 11,
          controls: ['zoomControl'],
        });
        setStatus('ready');
      })
      .catch(() => { if (!cancelled) setStatus('failed'); });

    return () => {
      cancelled = true;
      map.current?.destroy();
      map.current = null;
      mapsApi.current = null;
    };
  }, [apiKey]);

  useEffect(() => {
    const currentMap = map.current;
    const api = mapsApi.current;
    if (!currentMap || !api) return;

    currentMap.geoObjects.removeAll();
    const mappedPoints = points.filter(hasCoordinates);
    mappedPoints.forEach((point) => {
      const isSelected = point.code === selectedPoint?.code;
      const title = escapeHtml(point.name);
      const address = escapeHtml(point.address);
      const type = point.type === 'POSTAMAT' ? 'Постамат' : 'Пункт выдачи';
      const marker = new api.Placemark(
        [point.latitude, point.longitude],
        { balloonContentHeader: title, balloonContentBody: `${type}<br>${address}` },
        { preset: isSelected ? 'islands#redCircleDotIcon' : point.type === 'POSTAMAT' ? 'islands#violetCircleDotIcon' : 'islands#blueCircleDotIcon' },
      );
      marker.events.add('click', () => onSelectRef.current(point));
      currentMap.geoObjects.add(marker);
    });

    if (mappedPoints.length === 1) {
      currentMap.setCenter([mappedPoints[0].latitude, mappedPoints[0].longitude], 14, { duration: 250 });
    } else if (mappedPoints.length > 1) {
      const latitudes = mappedPoints.map((point) => point.latitude);
      const longitudes = mappedPoints.map((point) => point.longitude);
      currentMap.setBounds(
        [[Math.min(...latitudes), Math.min(...longitudes)], [Math.max(...latitudes), Math.max(...longitudes)]],
        { checkZoomRange: true, zoomMargin: 32 },
      );
    }
  }, [points, selectedPoint?.code, status]);

  return (
    <div data-lenis-prevent className="relative h-[300px] min-w-0 overflow-hidden rounded-xl border border-border bg-[#eef3f8] sm:h-[360px] lg:h-[420px]">
      <div ref={mapElement} aria-label={`Карта пунктов выдачи: ${provider}`} className="h-full w-full" />
      {displayStatus !== 'ready' && (
        <div role="status" className="absolute inset-0 flex items-center justify-center bg-surface-soft/95 px-6 text-center text-sm text-muted">
          {displayStatus === 'loading' && 'Загружаем карту…'}
          {displayStatus === 'missing-key' && 'Карта пока не подключена. Выберите пункт из списка.'}
          {displayStatus === 'failed' && 'Карта сейчас недоступна. Выберите пункт из списка.'}
        </div>
      )}
      {status === 'ready' && !points.some(hasCoordinates) && (
        <div role="status" className="absolute inset-x-3 bottom-3 rounded-lg bg-white/95 p-3 text-center text-xs text-muted shadow-sm">
          Координаты пунктов не загрузились. Выберите пункт из списка.
        </div>
      )}
    </div>
  );
}
