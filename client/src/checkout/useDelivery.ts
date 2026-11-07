import { useEffect, useReducer } from 'react';
import { api } from '../services/api';
import { deliveryReducer, initialDeliveryState } from './deliveryState';

export function useDelivery(address = '') {
  const [delivery, dispatchDelivery] = useReducer(deliveryReducer, initialDeliveryState);
  const { city, selectedCity, requestId, method: deliveryMethod } = delivery;
  const deliveryAddress = deliveryMethod === 'yandex' ? address.trim() : '';
  useEffect(() => {
    if (city.trim().length < 2 || selectedCity) return;
    let cancelled = false;
    const timeout = setTimeout(async () => {
      try {
        const matches = await api.delivery.getCdekCities(city.trim());
        if (!cancelled) dispatchDelivery({ type: 'citiesLoaded', requestId, cities: matches });
      } catch {
        if (!cancelled) dispatchDelivery({ type: 'citiesLoaded', requestId, cities: [], error: true });
      }
    }, 400);
    return () => { cancelled = true; clearTimeout(timeout); };
  }, [city, requestId, selectedCity]);

  // Calculate only after the CDEK city has been explicitly selected.
  useEffect(() => {
    if (city.trim().length < 2 || (deliveryMethod === 'cdek' && !selectedCity)) return;

    let cancelled = false;
    const timeout = setTimeout(async () => {
      if (cancelled) return;
      // allSettled: a failing points provider must not wipe successfully
      // calculated delivery options (and vice versa).
      const [optionsRes, cdekRes] = await Promise.allSettled([
        api.delivery.calculate(city.trim(), undefined, selectedCity?.code, deliveryAddress || undefined),
        selectedCity ? api.delivery.getCdekPoints(city.trim(), selectedCity.code) : Promise.resolve([]),
      ]);
      if (cancelled) return;
      const options = optionsRes.status === 'fulfilled' ? optionsRes.value : [];
      const cdekPts = cdekRes.status === 'fulfilled' ? cdekRes.value : [];
      dispatchDelivery({ type: 'loaded', requestId, options, pickupPoints: cdekPts });
    }, 800);

    return () => {
      cancelled = true;
      clearTimeout(timeout);
    };
  }, [city, requestId, selectedCity, deliveryMethod, deliveryAddress]);

  return [delivery, dispatchDelivery] as const;
}
