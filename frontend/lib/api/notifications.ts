import apiClient from "@/lib/api-client";
import { Notification } from "@/lib/types";

export const notificationsApi = {
  // Get all notifications
  getAll: async (): Promise<Notification[]> => {
    const response = await apiClient.get("/api/notifications");
    // Backend returns { total, data }, extract data array
    return response.data.data || response.data || [];
  },

  // Get notification by id
  getById: async (userId: number, notification_id: number): Promise<Notification> => {
    const response = await apiClient.get(`/api/notifications/${userId}/${notification_id}`);
    return response.data;
  },

  // Mark notification as read
  markAsRead: async (id: number): Promise<Notification> => {
    const response = await apiClient.put(`/api/notifications/${id}/read`);
    return response.data;
  },

  // Get unread count
  getUnreadCount: async (): Promise<number> => {
    const response = await apiClient.get("/api/notifications/unread-count");
    return response.data.count;
  },

  // Send notification (editor/admin)
  send: async (data: {
    recipient_id: number;
    title: string;
    message: string;
    type?: string;
  }): Promise<Notification> => {
    const response = await apiClient.post("/api/notifications", data);
    return response.data;
  },
};
