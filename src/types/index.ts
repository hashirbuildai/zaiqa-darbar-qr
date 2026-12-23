export type MenuCategory =
  | 'Signature BBQ'
  | 'Karahi & Handi'
  | 'Biryani & Rice'
  | 'Tandoor & Sides'
  | 'Desserts & Drinks';

export type SpiceLevel = 'Mild' | 'Medium' | 'Spicy' | 'None';

export interface MenuItem {
  id: string;
  name: string;
  description: string;
  category: MenuCategory;
  price: number;
  imageUrl: string;
  fallbackImage: string;
  available: boolean;
  spiceLevel: SpiceLevel;
  servingNote?: string;
  featured?: boolean;
}

export interface TableInfo {
  code: string; // e.g., "01", "02", "12"
  label: string; // e.g., "Table 01"
  seats: number;
  zone: string; // e.g., "Main Hall", "Rooftop", "Family Cabin"
}

export interface CartItem {
  menuItemId: string;
  name: string;
  price: number;
  quantity: number;
  note: string;
  imageUrl: string;
  fallbackImage: string;
}

export type OrderStatus =
  | 'pending'
  | 'accepted'
  | 'preparing'
  | 'ready'
  | 'served'
  | 'completed'
  | 'cancelled';

export interface TableOrder {
  id: string;
  tableCode: string;
  tableLabel: string;
  items: CartItem[];
  orderNote: string;
  subtotal: number;
  total: number;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
}

export type WaiterCallStatus = 'pending' | 'acknowledged' | 'handled';

export type WaiterReason =
  | 'General Assistance'
  | 'Water & Cutlery'
  | 'Extra Plates / Napkins'
  | 'Bring the Bill';

export interface WaiterCall {
  id: string;
  tableCode: string;
  tableLabel: string;
  message: string; // e.g., "Waiter Required — Table 01"
  reason: WaiterReason;
  status: WaiterCallStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant: 'success' | 'info' | 'warning' | 'error';
}
