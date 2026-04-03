import apiClient from "@/lib/api-client";
import { User, Trademark, Report, AdminDashboardStats } from "@/lib/types";

export const adminApi = {
  // Get dashboard statistics
  getDashboard: async (): Promise<AdminDashboardStats> => {
    const response = await apiClient.get("/api/admin/dashboard");
    return response.data;
  },

  // Get all users
  getUsers: async (): Promise<User[]> => {
    const response = await apiClient.get("/api/admin/users");
    return response.data;
  },

  // Change user role
  changeUserRole: async (userId: number, role: string): Promise<User> => {
    const response = await apiClient.put(`/api/admin/users/${userId}/role`, {
      role,
    });
    return response.data;
  },

  // Disable user
  disableUser: async (userId: number, reason: string): Promise<User> => {
    const response = await apiClient.put(`/api/admin/users/${userId}/disable`, {
      reason,
    });
    return response.data;
  },

  // Enable user
  enableUser: async (userId: number): Promise<User> => {
    const response = await apiClient.put(`/api/admin/users/${userId}/enable`);
    return response.data;
  },

  // Get pending applications
  getApplications: async (): Promise<Trademark[]> => {
    const response = await apiClient.get("/api/admin/applications");
    return response.data;
  },

  // Approve application
  approveApplication: async (
    id: number,
    data: {
      registration_date: string;
      order_number: string;
      admin_notes?: string;
    }
  ): Promise<Trademark> => {
    const response = await apiClient.post(
      `/api/admin/applications/${id}/approve`,
      data
    );
    return response.data;
  },

  // Deny application
  denyApplication: async (
    id: number,
    data: {
      reason: string;
      admin_notes?: string;
    }
  ): Promise<Trademark> => {
    const response = await apiClient.post(
      `/api/admin/applications/${id}/deny`,
      data
    );
    return response.data;
  },

  // Assign editor to trademark
  assignEditor: async (
    trademarkId: number,
    data: {
      editor_id: number;
      assignment_notes?: string;
    }
  ): Promise<Trademark> => {
    const response = await apiClient.post(
      `/api/admin/trademarks/${trademarkId}/assign-editor`,
      data
    );
    return response.data;
  },

  // Get all reports
  getReports: async (): Promise<{ total: number; data: Report[] }> => {
    const response = await apiClient.get("/api/admin/reports");
    return response.data;
  },

  // Get individual report detail
  getReportDetail: async (id: number): Promise<Report> => {
    const response = await apiClient.get(`/api/admin/reports/${id}`);
    return response.data;
  },

  // Update report
  updateReport: async (
    id: number,
    data: {
      assigned_editor_id?: number;
      priority?: string;
      admin_notes?: string;
    }
  ): Promise<Report> => {
    const response = await apiClient.put(`/api/admin/reports/${id}`, data);
    return response.data;
  },
};
