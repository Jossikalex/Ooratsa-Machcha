export type Role = "customer" | "admin" | "manager";

export type OrderType = "dine_in" | "takeaway";

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "preparing"
  | "ready"
  | "completed"
  | "cancelled";

export type ComplaintStatus = "open" | "in_progress" | "resolved";

export type PaymentMethod = "cash" | "cbe_birr" | "telebirr";

export type PaymentStatus = "unpaid" | "pending" | "paid" | "failed" | "refunded";

export interface Profile {
  id: string;
  email: string | null;
  full_name: string;
  phone: string | null;
  role: Role;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  name: string;
  description: string | null;
  image_url: string | null;
  sort_order: number;
  is_featured: boolean;
  created_at: string;
}

export interface Food {
  id: string;
  category_id: string | null;
  name: string;
  description: string | null;
  price: number;
  image_url: string | null;
  is_available: boolean;
  is_featured: boolean;
  created_at: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  food_id: string | null;
  name: string;
  unit_price: number;
  quantity: number;
}

export interface Order {
  id: string;
  user_id: string | null;
  status: OrderStatus;
  order_type: OrderType;
  table_number: string | null;
  phone: string | null;
  notes: string | null;
  subtotal: number;
  total: number;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  payment_reference: string | null;
  guest_name?: string | null;
  guest_email?: string | null;
  created_at: string;
  updated_at: string;
  order_items?: OrderItem[];
  order_tracking?: OrderTrackingEvent[];
}

export interface OrderWithItems extends Order {
  order_items: OrderItem[];
}

export interface OrderTrackingEvent {
  id: string;
  order_id: string;
  status: OrderStatus;
  note: string | null;
  actor_id: string | null;
  created_at: string;
}

export interface Review {
  id: string;
  order_id: string;
  user_id: string;
  food_id: string;
  rating: number;
  comment: string | null;
  author_name: string;
  is_visible: boolean;
  created_at: string;
}

export interface FoodRating {
  food_id: string;
  average_rating: number;
  review_count: number;
}

export interface GuestOrderResult {
  order_id: string;
  access_token: string;
}

export interface Complaint {
  id: string;
  user_id: string;
  order_id: string | null;
  subject: string;
  message: string;
  status: ComplaintStatus;
  response: string | null;
  created_at: string;
  updated_at: string;
  profiles?: { full_name: string | null; email: string | null } | null;
}

export interface CartItem {
  id: string;
  name: string;
  price: number;
  image_url: string | null;
  quantity: number;
}
