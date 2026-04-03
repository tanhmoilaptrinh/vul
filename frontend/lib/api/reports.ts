import apiClient from "@/lib/api-client";
import { Report, ReportFormData } from "@/lib/types";

export const reportsApi = {
  // Create report (client)
  create: async (data: ReportFormData): Promise<Report> => {
    const response = await apiClient.post("/api/reports", data);
    return response.data;
  },

  // Get report by ID
  getById: async (id: number): Promise<Report> => {
    const response = await apiClient.get(`/api/reports/${id}`);
    return response.data;
  },

  // Update report (editor)
  update: async (id: number, data: Partial<Report>): Promise<Report> => {
    const response = await apiClient.put(`/api/reports/${id}`, data);
    return response.data;
  },
};
