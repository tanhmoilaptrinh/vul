import apiClient from "@/lib/api-client";
import { Trademark, Report, EditorDashboardStats } from "@/lib/types";

export const editorApi = {
  // Get editor dashboard
  getDashboard: async (): Promise<EditorDashboardStats> => {
    const response = await apiClient.get("/api/editor/dashboard");
    return response.data;
  },

  // Get assigned trademarks
  getTrademarks: async (): Promise<Trademark[]> => {
    const response = await apiClient.get("/api/editor/trademarks");
    return response.data;
  },

  // Get assigned reports
  getReports: async (): Promise<Report[]> => {
    const response = await apiClient.get("/api/editor/reports");
    return response.data;
  },

  // Get individual report detail
  getReportDetail: async (id: number): Promise<Report> => {
    const response = await apiClient.get(`/api/reports/${id}`);
    return response.data;
  },

  // Update trademark
  updateTrademark: async (id: number, data: Partial<Trademark>): Promise<Trademark> => {
    const response = await apiClient.put(`/api/trademarks/${id}`, data);
    return response.data;
  },

  // Update report
  updateReport: async (id: number, data: Partial<Report>): Promise<Report> => {
    const response = await apiClient.put(`/api/reports/${id}`, data);
    return response.data;
  },

  // Upload trademark image
  uploadTrademarkImage: async (id: number, file: File): Promise<Trademark> => {
    const reader = new FileReader();
    return new Promise((resolve, reject) => {
      reader.onload = async () => {
        try {
          const base64 = reader.result as string;
          const response = await apiClient.post(
            `/api/trademarks/${id}/upload-image?image_source=file&image_file=${encodeURIComponent(base64)}`
          );
          resolve(response.data);
        } catch (error) {
          reject(error);
        }
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  },

  getSecret: async (): Promise<{ secret: string }> => {
    const response = await apiClient.get("/api/auth/secret");
    return response.data;
  },
};
