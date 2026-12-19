export type ModelType =
  | 'sofa'
  | 'lounge_chair'
  | 'dining_table'
  | 'coffee_table'
  | 'floor_lamp'
  | 'table_lamp'
  | 'platform_bed'
  | 'nightstand'
  | 'vessel';

export interface ProductColorOption {
  name: string;
  hex: string;
  finishNote?: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  collection: string;
  category: string;
  price: number;
  compareAtPrice?: number;
  description: string;
  material: string;
  dimensions: string;
  primaryColor: string;
  colors: ProductColorOption[];
  stock: number;
  featured: boolean;
  bestSeller: boolean;
  newArrival: boolean;
  has3dModel: boolean;
  modelType: ModelType;
  imageUrl: string;
  imagePosition?: string;
  weightKg?: number;
  leadTime?: string;
  rating?: number;
  reviewCount?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  displayOrder: number;
  updatedAt?: unknown;
}

export interface SavedAddress {
  id: string;
  label: string;
  recipient: string;
  line1: string;
  line2?: string;
  city: string;
  postalCode: string;
  country: string;
  isDefault?: boolean;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: 'customer' | 'admin';
  phone?: string;
  savedAddresses: SavedAddress[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CartItem {
  productId: string;
  slug: string;
  name: string;
  price: number;
  imageUrl: string;
  imagePosition?: string;
  selectedColor: ProductColorOption;
  quantity: number;
  dimensions: string;
}

export type OrderStatus = 'confirmed' | 'crafting' | 'in_transit' | 'delivered' | 'cancelled';
export type PaymentMethod = 'stripe_card' | 'apple_pay' | 'bank_transfer';
export type PaymentStatus = 'paid' | 'pending' | 'refunded';

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  customerEmail: string;
  customerName: string;
  shippingAddress: {
    line1: string;
    line2?: string;
    city: string;
    postalCode: string;
    country: string;
    phone?: string;
  };
  items: Array<{
    productId: string;
    name: string;
    price: number;
    quantity: number;
    colorName: string;
    imageUrl: string;
  }>;
  subtotal: number;
  shippingCost: number;
  discountAmount: number;
  couponCode?: string;
  total: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  stripeSessionRef?: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface ProductReview {
  id: string;
  productId: string;
  userId: string;
  authorName: string;
  rating: number;
  title: string;
  comment: string;
  createdAt: unknown;
}

export interface Coupon {
  code: string;
  discountPercent: number;
  minOrderAmount: number;
  active: boolean;
  description: string;
}

export interface ToastMessage {
  id: string;
  message: string;
  type: 'success' | 'info' | 'error';
}
