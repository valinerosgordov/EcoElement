import type { DeliveryOption, DeliveryPoint } from '../types';

export type DeliveryMethod = 'cdek' | 'yandex' | 'dalli' | 'pickup';

export const PROVIDER_BY_METHOD: Record<Exclude<DeliveryMethod, 'pickup'>, string> = {
  cdek: 'СДЭК',
  yandex: 'Яндекс',
  dalli: 'Dalli',
};

interface DeliveryState {
  city: string;
  method: DeliveryMethod;
  requestId: number;
  options: DeliveryOption[];
  pickupPoints: DeliveryPoint[];
  selectedOption: DeliveryOption | null;
  selectedPoint: DeliveryPoint | null;
  loading: boolean;
  error: boolean;
}

type DeliveryAction =
  | { type: 'cityChanged'; city: string }
  | { type: 'methodChanged'; method: DeliveryMethod }
  | { type: 'loaded'; requestId: number; options: DeliveryOption[]; pickupPoints: DeliveryPoint[] }
  | { type: 'optionSelected'; option: DeliveryOption }
  | { type: 'pointSelected'; point: DeliveryPoint };

export const initialDeliveryState: DeliveryState = {
  city: '',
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
  return method === 'pickup' ? null : options.find(option => option.provider === PROVIDER_BY_METHOD[method]) ?? null;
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
      };
    case 'methodChanged':
      return {
        ...state,
        method: action.method,
        selectedOption: pickOption(state.options, action.method),
        selectedPoint: null,
      };
    case 'loaded':
      // Ignore an obsolete response even if the user has returned to the same city.
      if (action.requestId !== state.requestId) return state;
      return {
        ...state,
        options: action.options,
        pickupPoints: action.pickupPoints,
        selectedOption: pickOption(action.options, state.method),
        selectedPoint: null,
        loading: false,
        error: action.options.length === 0,
      };
    case 'optionSelected':
      if (state.method === 'pickup' || state.loading || !state.options.includes(action.option)
        || action.option.provider !== PROVIDER_BY_METHOD[state.method]) return state;
      return { ...state, selectedOption: action.option };
    case 'pointSelected':
      if (state.method !== 'pickup' || state.loading || !state.pickupPoints.includes(action.point)) return state;
      return { ...state, selectedPoint: action.point };
  }
}
