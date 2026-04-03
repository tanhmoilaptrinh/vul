// User Types
export type UserRole = "client" | "editor" | "admin";

export interface User {
  id: number;
  email: string;
  name: string;
  role: UserRole;
  phone?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
  user: User;
}

// Trademark Types
export type TrademarkStatus = "pending" | "registered" | "rejected" | "expired";

export interface Trademark {
  id: number;
  order_number?: string;
  mark_name: string;
  owner_name: string;
  owner_contact?: string;
  owner_phone?: string;
  application_date?: string;
  registration_date?: string;
  status: TrademarkStatus;
  class_number: string;
  description?: string;
  image_url?: string;
  created_by?: number;
  assigned_editor?: number;
  created_at: string;
  updated_at: string;
}

export interface TrademarkSearchParams {
  query?: string;
  status?: TrademarkStatus;
  class_number?: string;
  page?: number;
  limit?: number;
}

export interface TrademarkListResponse {
  total: number;
  page: number;
  limit: number;
  data: Trademark[];
}

// Report Types
export type ReportPriority = "low" | "medium" | "high";
export type ReportStatus = "open" | "in_progress" | "resolved" | "rejected";

export interface Report {
  id: number;
  user_id: number;
  trademark_id: number;
  title: string;
  content: string;
  priority: ReportPriority;
  status: ReportStatus;
  response?: string;
  resolution_notes?: string;
  assigned_editor?: number;
  created_at: string;
  updated_at: string;
}

// Notification Types
export interface Notification {
  id: number;
  user_id: number;
  title: string;
  message: string;
  type?: string;
  is_read: boolean;
  created_at: string;
}

// Form Types
export interface RegisterFormData {
  email: string;
  password: string;
  name: string;
  phone?: string;
}

export interface LoginFormData {
  email: string;
  password: string;
}

export interface TrademarkRegisterFormData {
  mark_name: string;
  owner_name: string;
  owner_contact: string;
  owner_phone?: string;
  class_number: string;
  description: string;
  image_source: "url" | "file";
  image_url?: string;
  image_file?: File;
  documents?: File[];
}

export interface DocumentUploadResponse {
  trademark_id: number;
  uploaded: {
    filename: string;
    size: number;
    url: string;
  }[];
  errors: string[];
}

export interface ReportFormData {
  trademark_id: number;
  title: string;
  content: string;
  priority: ReportPriority;
}

export interface ForgotPasswordFormData {
  email: string;
}

export interface VerifyOTPFormData {
  email: string;
  otp: string;
  new_password: string;
}

// Dashboard Types
export interface AdminDashboardStats {
  total_users: number;
  total_trademarks: number;
  pending_applications: number;
  open_reports: number;
  active_editors: number;
}

export interface EditorDashboardStats {
  assigned_trademarks: number;
  assigned_reports: number;
  pending_reports: number;
}

// Workspace Types
export interface WorkspaceItem {
  id: number;
  user_id: number;
  trademark_id: number;
  added_at: string;
}

export interface WorkspaceItemWithTrademark extends WorkspaceItem {
  trademark: Trademark;
}
