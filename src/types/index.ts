// Customer Types
export interface Customer {
  _id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  gender: 'male' | 'female' | 'other' | '';
  occupation: string;
  dateOfBirth: string | null;
  age: number;
  tags: string[];
  notes: string;
  lastContactDate?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerInput {
  name: string;
  email: string;
  phone: string;
  address: string;
  gender: 'male' | 'female' | 'other' | '';
  occupation: string;
  dateOfBirth: string | null;
  tags: string[];
  notes: string;
}

// Interaction Types
export interface Interaction {
  _id: string;
  customerId: string;
  type: 'email' | 'phone' | 'in-person' | 'video' | 'other';
  date: string;
  notes: string;
  followUpDate: string | null;
  followUpCompleted: boolean;
  createdAt: string;
}

export interface InteractionInput {
  customerId: string;
  type: 'email' | 'phone' | 'in-person' | 'video' | 'other';
  date: string;
  notes: string;
  followUpDate: string | null;
}

// Activity Log Types
export interface ActivityLog {
  _id: string;
  entityType: 'customer' | 'interaction';
  entityId: string;
  action: 'create' | 'update' | 'delete';
  userId: string;
  username: string;
  details: string;
  createdAt: string;
}

// Filter Types
export interface CustomerFilter {
  search?: string;
  gender?: string;
  minAge?: number;
  maxAge?: number;
  tags?: string[];
  hasFollowUp?: boolean;
  inactiveMonths?: number;
}

// Dashboard Stats
export interface DashboardStats {
  totalCustomers: number;
  newCustomersThisMonth: number;
  upcomingFollowUps: number;
  avgAge: number;
  genderDistribution: { gender: string; count: number }[];
  ageDistribution: { range: string; count: number }[];
  customerGrowth: { month: string; count: number }[];
  interactionFrequency: { type: string; count: number }[];
  inactiveCustomers: number;
}

// User Role Types
export type UserRole = 'admin' | 'staff';

export interface AuthUser {
  _id: string;
  username: string;
  role: UserRole;
  createdAt: string;
}