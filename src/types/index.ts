export interface Product {
  id: string;
  name: string;
  description: string;
  imageUrl?: string;
  qrCode: string;
  price?: number;
  quantity?: number;
  categoryId?: number;
  categoryName?: string;
  createdAt: string;
  updatedAt: string;
  status: 'active' | 'removed';
}

export interface Category {
  id: number;
  name: string;
  description?: string;
  color?: string;
  createdAt: string;
  updatedAt: string;
  userId?: string;
  productCount?: number;
}

export interface ProductAnalytics {
  totalProducts: number;
  activeProducts: number;
  removedProducts: number;
  productsAddedToday: number;
  productsRemovedToday: number;
  productsAddedThisWeek: number;
  productsRemovedThisWeek: number;
  productsAddedThisMonth: number;
  productsRemovedThisMonth: number;
}

export interface ChartData {
  name: string;
  value: number;
  date?: string;
}

export interface User {
  id: string;
  email: string;
  name: string;
}
