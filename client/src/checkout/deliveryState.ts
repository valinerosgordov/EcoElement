import type { CdekCity, CdekSelection, DeliveryOption, DeliveryPoint } from '../types';

export type DeliveryMethod = 'cdek' | 'yandex' | 'dalli';

export const PROVIDER_BY_METHOD: Record<DeliveryMethod, string> = {
  cdek: 'СДЭК',
  yandex: 'Яндекс',
  dalli: 'Dalli',
};

export interface DeliveryState {
  city: string;
  cities: CdekCity[];
  selectedCity: CdekCity | null;
  searchingCities: boolean;
  citySearchError: boolean;
  method: DeliveryMethod;
  requestId: number;
  options: DeliveryOption[];
  pickupPoints: DeliveryPoint[];
  selectedOption: DeliveryOption | null;
  selectedPoint: DeliveryPoint | null;
  loading: boolean;
  error: boolean;
}

export type DeliveryAction =
  | { type: 'cityChanged'; city: string }
  | { type: 'citiesLoaded'; requestId: number; cities: CdekCity[]; error?: boolean }
  | { type: 'citySelected'; city: CdekCity }
  | { type: 'methodChanged'; method: DeliveryMethod }
  | { type: 'loaded'; requestId: number; options: DeliveryOption[]; pickupPoints: DeliveryPoint[] }
  | { type: 'optionSelected'; option: DeliveryOption }
  | { type: 'pointSelected'; point: DeliveryPoint };

export const initialDeliveryState: DeliveryState = {
  city: '',
  cities: [],
  selectedCity: null,
  searchingCities: false,
  citySearchError: false,
  method: 'cdek',
  requestId: 0,
  options: [],
  pickupPoints: [],
  selectedOption: null,
  selectedPoint: null,
  loading: false,
  error: false,
};

function pickOption(options: DeliveryOption[], method: DeliveryMethod): DeliveryOption | null {
  const matching = options.filter(option => option.provider === PROVIDER_BY_METHOD[method] && isValidOption(option) && (method !== 'cdek' || [136, 137, 368].includes(option.tariffCode ?? 0)));
  return method === 'cdek' ? matching.find(option => option.tariffCode === 136) ?? matching[0] ?? null : matching[0] ?? null;
}

export function deliveryReducer(state: DeliveryState, action: DeliveryAction): DeliveryState {
  switch (action.type) {
    case 'cityChanged':
      return {
        ...initialDeliveryState,
        city: action.city,
        method: state.method,
        requestId: state.requestId + 1,
        loading: action.city.trim().length >= 2,
        searchingCities: action.city.trim().length >= 2,
      };
    case 'citiesLoaded':
      if (action.requestId !== state.requestId || state.selectedCity) return state;
      return { ...state, cities: action.cities, searchingCities: false, citySearchError: !!action.error,
        loading: state.method === 'cdek' ? false : state.loading };
    case 'citySelected':
      if (!state.cities.includes(action.city) || !Number.isInteger(action.city.code) || action.city.code <= 0) return state;
      return { ...state, city: action.city.city, selectedCity: action.city, cities: [],
        options: [], pickupPoints: [], selectedOption: null, selectedPoint: null,
        requestId: state.requestId + 1, searchingCities: false, citySearchError: false, loading: true, error: false };
    case 'methodChanged':
      return {
        ...state,
        method: action.method,
        selectedOption: pickOption(state.options, action.method),
        selectedPoint: null,
      };
    case 'loaded': {
      // Ignore an obsolete response even if the user has returned to the same city.
      if (action.requestId !== state.requestId) return state;
      const options = action.options.filter(option => option.provider !== 'СДЭК'
        || (state.selectedCity !== null && option.cityCode === state.selectedCity.code));
      return {
        ...state,
        options,
        pickupPoints: action.pickupPoints,
        selectedOption: pickOption(options, state.method),
        selectedPoint: null,
        loading: false,
        error: options.length === 0,
      };
    }
    case 'optionSelected':
      if (state.loading || !isValidOption(action.option) || !state.options.includes(action.option)
        || action.option.provider !== PROVIDER_BY_METHOD[state.method]) return state;
      return { ...state, selectedOption: action.option, selectedPoint: null };
    case 'pointSelected':
      if (state.method !== 'cdek' || state.loading || !state.pickupPoints.includes(action.point)
        || !pointMatchesOption(action.point, state.selectedOption)) return state;
      return { ...state, selectedPoint: action.point };
  }
}

export function isValidOption(option: DeliveryOption): boolean {
  return option.provider !== 'СДЭК' || (Number.isInteger(option.tariffCode) && (option.tariffCode ?? 0) > 0
    && Number.isInteger(option.cityCode) && (option.cityCode ?? 0) > 0 && [3, 4, 7].includes(option.deliveryMode ?? 0));
}

export function requiresDeliveryPoint(option: DeliveryOption | null): boolean {
  return option?.provider === 'СДЭК' && (option.deliveryMode === 4 || option.deliveryMode === 7);
}

export function pointMatchesOption(point: DeliveryPoint, option: DeliveryOption | null): boolean {
  return requiresDeliveryPoint(option) && point.code.trim().length > 0 && point.provider === 'СДЭК' && point.cityCode === option?.cityCode
    && point.type === (option?.deliveryMode === 7 ? 'POSTAMAT' : 'PVZ');
}

export function buildCdekSelection(option: DeliveryOption | null, point: DeliveryPoint | null, address: string): CdekSelection | null {
  if (!option || option.provider !== 'СДЭК' || !isValidOption(option)) return null;
  if (requiresDeliveryPoint(option) ? !point || !pointMatchesOption(point, option) : !address.trim()) return null;
  return {
    tariffCode: option.tariffCode!, deliveryMode: option.deliveryMode!, cityCode: option.cityCode!,
    ...(requiresDeliveryPoint(option) ? { pointCode: point!.code } : { address: address.trim() }),
  };
}
