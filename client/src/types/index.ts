export interface Product {
  id: number;
  name: string;
  slug: string;
  shortDescription: string;
  description: string;
  category: ProductCategory;
  actionTitle?: string | null;
  indicationsTitle?: string | null;
  ingredientsTitle?: string | null;
  usageTitle?: string | null;
  actionDescription?: string | null;
  indications?: string | null;
  ingredients: string;
  usageInstructions: string;
  imageUrls: string[];
  price: number | null;
  discountPrice?: number | null;
  packagePrice?: number | null;
  certificateImageUrl?: string | null;
  isAvailable: boolean;
  sortOrder?: number;
}

export const ProductCategory = {
  Health: 0,
  Beauty: 1,
  Promotions: 2,
} as const;

export type ProductCategory = (typeof ProductCategory)[keyof typeof ProductCategory];

export const BlogArticleCategory = {
  Experts: 0,
  UsefulMaterials: 1,
  Doctors: 2,
} as const;

export type BlogArticleCategory = (typeof BlogArticleCategory)[keyof typeof BlogArticleCategory];

export interface BlogArticle {
  id: number;
  title: string;
  slug: string;
  excerpt: string;
  coverImageUrl: string | null;
  category: BlogArticleCategory;
  subcategory: string | null;
  videoUrl: string | null;
  tags: string[];
  sourceUrl: string | null;
  sourceName: string | null;
  isPublished: boolean;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string | null;
}

export interface BlogArticleDetail extends BlogArticle {
  contentHtml: string | null;
}

export interface BlogArticlePagedResponse {
  articles: BlogArticle[];
  totalCount: number;
  page: number;
  pageSize: number;
}

export interface UpsertBlogArticleData {
  title: string;
  slug?: string;
  excerpt: string;
  contentHtml?: string | null;
  coverImageUrl?: string | null;
  category: BlogArticleCategory;
  subcategory?: string | null;
  videoUrl?: string | null;
  tags: string[];
  sourceUrl?: string | null;
  sourceName?: string | null;
  isPublished: boolean;
}

export interface ParsedBlogArticle extends UpsertBlogArticleData {
  slug: string;
  contentHtml: string | null;
  coverImageUrl: string | null;
  sourceUrl: string;
  sourceName: string;
}

export interface ParseBlogArticleData {
  url: string;
  category?: BlogArticleCategory;
  subcategory?: string | null;
  tags?: string[];
}

export interface Review {
  productGroupKeys?: string[];
  id: number;
  authorName: string;
  text: string;
  rating: number;
  productId: number | null;
  isApproved?: boolean;
  createdAt: string;
  /** Video review carried over from the previous site; null for text reviews. */
  videoUrl?: string | null;
  /** Case-study photos carried over from the previous site. */
  imageUrls?: string[] | null;
}

export interface ReviewFormData {
  productGroupKey?: string | null;
  authorName: string;
  text: string;
  rating: number;
  productId: number | null;
}

export interface ReviewProductGroup {
  key: string;
  name: string;
  productSlugs: string[];
}

export interface Inquiry {
  name: string;
  phone: string;
  email?: string;
  message: string;
}

export interface Certificate {
  id: number;
  title: string;
  imageUrl: string;
}

export interface Promotion {
  id: number;
  title: string;
  description: string;
  imageUrl: string;
}

// Auth types
export interface User {
  id: number;
  email: string;
  firstName: string;
  lastName: string | null;
  phone: string | null;
  role: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: User;
}

export interface LoginData {
  email: string;
  password: string;
}

export interface RegisterData {
  email: string;
  password: string;
  firstName: string;
  lastName?: string;
  phone?: string;
}

export interface UpdateProfileData {
  firstName: string;
  lastName?: string;
  phone?: string;
}

// Order types
export interface OrderItem {
  productId: number;
  productName: string;
  productSlug: string | null;
  productImage: string | null;
  quantity: number;
  unitPrice: number;
}

export interface Order {
  id: number;
  paymentAccessToken?: string | null;
  delivery?: OrderDelivery | null;
  status: string;
  totalAmount: number;
  packagingCost: number;
  deliveryCost: number;
  shippingAddress: string | null;
  phone: string | null;
  comment: string | null;
  informationSource: string | null;
  promoCode: string | null;
  discountAmount: number;
  createdAt: string;
  items: OrderItem[];
}

export interface CreateOrderData {
  expectedTotalAmount?: number;
  recipientName?: string;
  shippingAddress: string;
  phone: string;
  comment?: string;
  bonusToSpend?: number;
  deliveryCost?: number;
  paymentMethod?: 'online';
  deliveryProvider?: string;
  cdek?: CdekSelection;
  yandex?: YandexSelection;
  informationSource?: string;
  promoCode?: string;
  agreePersonalData?: boolean;
  agreeOffer?: boolean;
  items: { productId: number; quantity: number }[];
}

export interface CreateGuestOrderData {
  expectedTotalAmount?: number;
  name: string;
  phone: string;
  email?: string;
  shippingAddress: string;
  comment?: string;
  deliveryCost?: number;
  paymentMethod?: 'online';
  deliveryProvider?: string;
  cdek?: CdekSelection;
  yandex?: YandexSelection;
  informationSource?: string;
  promoCode?: string;
  agreePersonalData?: boolean;
  agreeOffer?: boolean;
  items: { productId: number; quantity: number }[];
}

export interface AdminOrder extends Order {
  customerName: string;
  customerEmail: string;
  /** Online payment state: null until a payment row is created. */
  paymentStatus: 'pending' | 'waiting_for_capture' | 'succeeded' | 'canceled' | null;
  deliveryCost: number;
  bonusUsed: number;
  bonusEarned: number;
  paymentMethod: string;
  informationSource: string | null;
}

export interface InformationSource {
  id: number;
  name: string;
  sortOrder: number;
  isActive: boolean;
}

export interface PromoCode {
  id: number;
  code: string;
  description: string | null;
  discountPercent: number | null;
  discountAmount: number | null;
  minimumOrderAmount: number;
  startsAt: string | null;
  endsAt: string | null;
  isActive: boolean;
  appliesToPromotionalProducts: boolean;
  usageLimit: number | null;
  usedCount: number;
}

// Online payment types (YooKassa)
export interface PaymentInitiation {
  orderId: number;
  gatewayPaymentId: string;
  confirmationUrl: string;
}

export interface OrderPaymentStatus {
  orderId: number;
  paymentStatus: 'none' | 'pending' | 'waiting_for_capture' | 'succeeded' | 'canceled';
  orderStatus: string;
  amount: number;
  confirmationUrl: string | null;
}

export interface Dashboard {
  totalOrders: number;
  pendingOrders: number;
  totalRevenue: number;
  totalProducts: number;
  totalUsers: number;
  recentOrders: AdminOrder[];
}

// Delivery types
export interface CdekSelection {
  tariffCode: number;
  deliveryMode: number;
  cityCode: number;
  pointCode?: string;
  address?: string;
}

export interface YandexSelection {
  city: string;
  address: string;
  taxiClass: string;
  pointId?: string;
}

export interface OrderDelivery extends CdekSelection {
  provider: string;
  recipientName?: string | null;
  status: string;
  trackingNumber?: string | null;
  error?: string | null;
}

export interface CdekCity {
  code: number;
  city: string;
  region: string | null;
  subRegion: string | null;
}

export interface DeliveryOption {
  provider: string;
  name: string;
  price: number;
  deliveryDays: string | null;
  tariffCode?: number;
  deliveryMode?: number;
  cityCode?: number;
  taxiClass?: string;
}

export interface DeliveryPoint {
  type?: 'PVZ' | 'POSTAMAT';
  latitude?: number | null;
  longitude?: number | null;
  cityCode?: number;
  code: string;
  name: string;
  address: string;
  phone: string | null;
  workSchedule: string | null;
  provider: string;
}

// Cart types
export interface CartItem {
  product: Product;
  quantity: number;
}

/** Карточка аудитории «Подходит каждому» с товарами, которые выбрал администратор. */
export interface AudienceCard {
  audienceKey: string;
  products: Product[];
}
