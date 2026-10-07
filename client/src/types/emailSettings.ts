export interface EmailSettings {
  enabled: boolean;
  recipients: string[];
  smtpReady: boolean;
  configurationMessage: string;
  activationUtc: string | null;
}

export interface OrderEmailDelivery {
  id: number;
  orderId: number;
  eventType: 'Created' | 'Paid';
  recipient: string;
  status: 'Pending' | 'Sending' | 'Sent' | 'Failed';
  attempts: number;
  createdAt: string;
  sentAt: string | null;
  lastError: string | null;
}
