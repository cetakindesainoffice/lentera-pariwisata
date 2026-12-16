export type BookingStatus =
  | "pending"
  | "awaiting_final_verification"
  | "dp_paid"
  | "paid_full"
  | "on_trip"
  | "completed"
  | "cancelled";

export type PaymentType = "dp_30" | "full_payment";
export type PaymentMethod = "bank_transfer" | "qris";
export type RequestType = "cancel" | "reschedule";
export type RequestStatus = "pending" | "approved" | "rejected" | "cancelled";
export type RefundStatus = "none" | "pending" | "approved" | "paid" | "rejected";
export type AdminRole = "admin" | "super_admin";
export type BusOperationalStatus = "available" | "on_trip" | "maintenance";

export type AppSettings = {
  id: number;
  company_name: string;
  legal_name: string | null;
  address: string | null;
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  logo_url: string | null;
  qris_image_url: string | null;
  terms_version: string;
  dp_percentage: number;
  dp_due_hours: number;
  refund_sla_days: number;
};

export type BankAccount = {
  id: string;
  bank_name: string;
  account_number: string;
  account_holder: string;
  is_active: boolean;
  sort_order: number;
};

export type Bus = {
  id: string;
  name: string;
  slug: string;
  plate_number: string;
  bus_type: string | null;
  capacity: number;
  facilities: string[];
  description: string | null;
  is_active: boolean;
  operational_status: BusOperationalStatus;
  created_at: string;
  updated_at: string;
  bus_images?: BusImage[];
};

export type BusImage = {
  id: string;
  bus_id: string;
  image_url: string;
  alt_text: string | null;
  sort_order: number;
  is_primary: boolean;
};

export type Destination = {
  id: string;
  city_name: string;
  slug: string;
  province: string | null;
  description: string | null;
  min_days: number;
  is_active: boolean;
};

export type BusDestinationPrice = {
  id: string;
  bus_id: string;
  destination_id: string;
  price_per_day: number;
};

export type BookingItem = {
  id: string;
  booking_id: string;
  bus_id: string;
  start_date: string;
  end_date: string;
  total_days: number;
  price_per_day: number;
  subtotal: number;
  driver_name: string | null;
  driver_phone: string | null;
  co_driver_name: string | null;
  assigned_at: string | null;
  is_active: boolean;
  buses?: Pick<Bus, "id" | "name" | "plate_number" | "bus_type" | "capacity"> | null;
};

export type Booking = {
  id: string;
  booking_code: string;
  destination_id: string;
  start_date: string;
  end_date: string;
  total_days: number;
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  institution_name: string | null;
  passenger_count: number;
  pickup_location: string;
  pickup_time: string | null;
  total_price: number;
  dp_amount: number;
  dp_percentage: number;
  amount_paid: number;
  extra_charge_amount: number;
  extra_charge_note: string | null;
  payment_type: PaymentType;
  payment_method: PaymentMethod;
  dp_proof_url: string | null;
  dp_uploaded_at: string | null;
  dp_verified_at: string | null;
  final_proof_url: string | null;
  final_uploaded_at: string | null;
  final_verified_at: string | null;
  dp_due_at: string;
  status: BookingStatus;
  terms_version: string;
  reschedule_count: number;
  cancelled_at: string | null;
  cancel_reason: string | null;
  refund_amount: number;
  refund_status: RefundStatus;
  refund_proof_url: string | null;
  refund_paid_at: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  destinations?: Pick<Destination, "id" | "city_name" | "slug"> | null;
  booking_items?: BookingItem[];
};

export type BookingRequest = {
  id: string;
  booking_id: string;
  request_type: RequestType;
  status: RequestStatus;
  requested_start_date: string | null;
  requested_end_date: string | null;
  requested_destination_id: string | null;
  requested_item_ids: string[];
  reason: string;
  estimated_refund: number;
  approved_refund: number;
  price_difference: number;
  admin_note: string | null;
  reviewed_at: string | null;
  created_at: string;
  bookings?: Booking | null;
  destinations?: Pick<Destination, "id" | "city_name"> | null;
};

export type Profile = {
  id: string;
  full_name: string | null;
  role: AdminRole;
  is_active: boolean;
  created_at: string;
};

export type AuditLog = {
  id: number;
  actor_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  profiles?: Pick<Profile, "full_name"> | null;
};

export type BusSearchResult = {
  bus: Bus;
  pricePerDay: number;
  subtotal: number;
};

export type BookingWithRelations = Booking & {
  destinations:
    | (Pick<Destination, "id" | "city_name" | "slug"> & { min_days?: number })
    | null;
  booking_items: BookingItem[];
};
