export const DELIVERY_NOTICE_TEXT_KEY = 'cart.deliveryNotice';

export interface DeliveryNoticeContent {
  isActive: boolean;
  message: string;
  startsAt: string;
  endsAt: string;
}

export const EMPTY_DELIVERY_NOTICE: DeliveryNoticeContent = {
  isActive: false,
  message: '',
  startsAt: '',
  endsAt: '',
};

export function parseDeliveryNotice(value?: string): DeliveryNoticeContent {
  if (!value) return EMPTY_DELIVERY_NOTICE;
  try {
    const parsed = JSON.parse(value) as Partial<DeliveryNoticeContent>;
    return {
      isActive: parsed.isActive === true,
      message: typeof parsed.message === 'string' ? parsed.message : '',
      startsAt: typeof parsed.startsAt === 'string' ? parsed.startsAt : '',
      endsAt: typeof parsed.endsAt === 'string' ? parsed.endsAt : '',
    };
  } catch {
    return EMPTY_DELIVERY_NOTICE;
  }
}

export function isDeliveryNoticeVisible(notice: DeliveryNoticeContent, today = localDateString()): boolean {
  if (!notice.isActive || !notice.message.trim()) return false;
  return !(notice.startsAt && today < notice.startsAt || notice.endsAt && today > notice.endsAt);
}

function localDateString(): string {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
