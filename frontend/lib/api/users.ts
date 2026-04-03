import apiClient from "@/lib/api-client";
import { User, Trademark, Report, WorkspaceItemWithTrademark, WorkspaceItem } from "@/lib/types";

export const usersApi = {
  // Get current user profile
  getProfile: async (): Promise<User> => {
    const response = await apiClient.get("/api/users");
    return response.data;
  },

  // Update profile
  updateProfile: async (data: Partial<User>): Promise<User> => {
    const response = await apiClient.put("/api/users", data);
    return response.data;
  },

  // Get my trademarks
  getMyTrademarks: async (): Promise<Trademark[]> => {
    const response = await apiClient.get("/api/users/trademarks");
    return response.data;
  },

  // Get my reports
  getMyReports: async (): Promise<Report[]> => {
    const response = await apiClient.get("/api/users/reports");
    return response.data;
  },

  // Get my workspace
  getMyWorkspace: async (): Promise<WorkspaceItemWithTrademark[]> => {
    const response = await apiClient.get("/api/users/workspace");
    return response.data;
  },

  // Add trademark to workspace
  addToWorkspace: async (trademarkId: number): Promise<WorkspaceItem> => {
    const response = await apiClient.post("/api/users/workspace", {
      trademark_id: trademarkId,
    });
    return response.data;
  },

  // Remove trademark from workspace
  removeFromWorkspace: async (trademarkId: number): Promise<void> => {
    await apiClient.delete(`/api/users/workspace/${trademarkId}`);
  },

  // Check if trademark is in workspace
  checkInWorkspace: async (trademarkId: number): Promise<boolean> => {
    const response = await apiClient.get(`/api/users/workspace/${trademarkId}/check`);
    return response.data.in_workspace;
  },
};
