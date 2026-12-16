export type UserRole = 'customer' | 'owner' | 'admin';

export type FuelType = 'Petrol' | 'Diesel' | 'EV';
export type TransmissionType = 'Auto' | 'Manual';
export type CarType = 'Hatchback' | 'SUV' | 'MPV' | 'EV' | 'Sedan';
export type BookingStatus = 'pending' | 'confirmed' | 'rejected' | 'completed' | 'cancelled';
export type PaymentStatus = 'pending' | 'paid' | 'refunded' | 'failed';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  phone: string;
  license?: string;
  license_url?: string;
  verified: boolean;
  avatar_url?: string;
  created_at: string;
}

export interface Car {
  id: string;
  owner_id: string;
  owner_name?: string;
  owner_phone?: string;
  owner_verified?: boolean;
  name: string;
  brand: string;
  model_year: number;
  car_type: CarType;
  price_per_day: number;
  image: string;
  images: string[];
  seats: number;
  fuel: FuelType;
  transmission: TransmissionType;
  mileage: string;
  ac: boolean;
  features: string[];
  location: string;
  available: boolean;
  approved: boolean;
  rating: number;
  reviews_count: number;
  created_at: string;
}

export interface Booking {
  id: string;
  booking_code: string;
  car_id: string;
  user_id: string;
  car_name?: string;
  car_image?: string;
  car_location?: string;
  owner_id?: string;
  start_date: string;
  end_date: string;
  days: number;
  base_amount: number;
  insurance_amount: number;
  tax_amount: number;
  total_price: number;
  driver_name: string;
  driver_phone: string;
  driver_email: string;
  license_number: string;
  license_url?: string;
  status: BookingStatus;
  payment_status: PaymentStatus;
  payment_method: string;
  razorpay_order_id?: string;
  razorpay_payment_id?: string;
  created_at: string;
}

export interface Review {
  id: string;
  car_id: string;
  user_id: string;
  user_name: string;
  rating: number;
  comment: string;
  created_at: string;
}

export interface PriceBreakdown {
  days: number;
  pricePerDay: number;
  baseAmount: number;
  insuranceAmount: number;
  taxAmount: number;
  totalPrice: number;
}
