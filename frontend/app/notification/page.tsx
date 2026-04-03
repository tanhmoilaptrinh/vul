"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { notificationsApi } from "@/lib/api/notifications";
import { Notification } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Bell, User } from "lucide-react";
import ProtectedRoute from "@/components/shared/ProtectedRoute";
import LoadingSpinner from "@/components/shared/LoadingSpinner";

export default function NotificationPage() {
  return (
    <ProtectedRoute>
      <NotificationContent />
    </ProtectedRoute>
  );
}

function NotificationContent() {
  const { isAuthenticated, user } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [selectedNotification, setSelectedNotification] = useState<Notification | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (isAuthenticated) {
      loadNotifications();
    }
  }, [isAuthenticated]);

  const loadNotifications = async () => {
    try {
      setIsLoading(true);
      const data = await notificationsApi.getAll();
      setNotifications(data);
    //   Auto-select first notification if available
      if (data.length > 0 && !selectedNotification) {
        setSelectedNotification(data[0]);
        // Mark as read if unread
        if (!data[0].is_read) {
          await handleMarkAsRead(data[0].id);
        }
      }
    } catch (error) {
      console.error("Failed to load notifications:", error);
      setNotifications([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleMarkAsRead = async (notificationId: number) => {
    try {
      await notificationsApi.markAsRead(notificationId);
      // Update local state
      setNotifications((prev: Notification[]) =>
        prev.map((n: Notification) => n.id === notificationId ? { ...n, is_read: true } : n)
      );
      // Update selected notification if it's the one being marked
      if (selectedNotification?.id === notificationId) {
        setSelectedNotification({ ...selectedNotification, is_read: true });
      }
    } catch (error) {
      console.error("Failed to mark notification as read:", error);
    }
  };

  const handleSelectNotification = async (notification: Notification) => {
    if (!user?.id) {
      console.error("User not authenticated");
      return;
    }
    try {
      const notification_detail = await notificationsApi.getById(user.id, notification.id);
      setSelectedNotification(notification_detail);
      // Mark as read if unread
      if (!notification_detail.is_read) {
        await handleMarkAsRead(notification.id);
      }
    } catch (error) {
      console.error("Failed to select notification:", error);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("vi-VN", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <LoadingSpinner text="Đang tải thông báo..." />
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <Bell className="h-8 w-8" />
          Thông báo
        </h1>
        <p className="text-muted-foreground mt-2">
          Xem và quản lý tất cả thông báo của bạn
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[calc(100vh-12rem)]">
        {/* Left Column - Notification List */}
        <div className="lg:col-span-1">
          <Card className="h-full flex flex-col">
            <CardHeader>
              <CardTitle className="text-lg">Danh sách thông báo</CardTitle>
            </CardHeader>
            <CardContent className="flex-1 overflow-y-auto p-0">
              {notifications.length === 0 ? (
                <div className="p-6 text-center text-muted-foreground">
                  <Bell className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>Không có thông báo nào</p>
                </div>
              ) : (
                <div className="divide-y">
                  {notifications.map((notification) => (
                    <div
                      key={notification.id}
                      onClick={() => handleSelectNotification(notification)}
                      className={`p-4 cursor-pointer transition-colors hover:bg-accent ${
                        selectedNotification?.id === notification.id
                          ? "bg-accent border-l-4 border-l-primary"
                          : ""
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <p
                              className={`text-sm font-medium truncate ${
                                !notification.is_read ? "font-semibold" : ""
                              }`}
                            >
                              {notification.title}
                            </p>
                            {!notification.is_read && (
                              <div className="h-2 w-2 rounded-full bg-primary flex-shrink-0 mt-1" />
                            )}
                          </div>
                          {/* <p className="text-xs text-muted-foreground line-clamp-2">
                            {notification.message.length > 30
                              ? `${notification.message.substring(0, 30)}...`
                              : notification.message}
                          </p> */}
                          <p className="text-xs text-muted-foreground mt-1">
                            {new Date(notification.created_at).toLocaleDateString("vi-VN")}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Column - Notification Detail */}
        <div className="lg:col-span-2">
          <Card className="h-full flex flex-col">
            {selectedNotification ? (
              <>
                <CardHeader>
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <CardTitle className="text-2xl">
                          {selectedNotification.title}
                        </CardTitle>
                        {!selectedNotification.is_read && (
                          <Badge variant="default">Mới</Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <User className="h-4 w-4" />
                        <span>Người gửi: Admin</span>
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <Separator />
                <CardContent className="flex-1 overflow-y-auto">
                  <div className="space-y-4">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground mb-2">
                        Ngày tạo
                      </p>
                      <p className="text-base">
                        {formatDate(selectedNotification.created_at)}
                      </p>
                    </div>
                    <Separator />
                    <div>
                      <p className="text-sm font-medium text-muted-foreground mb-2">
                        Nội dung
                      </p>
                      <div className="prose prose-sm max-w-none">
                        <p className="text-base whitespace-pre-wrap leading-relaxed">
                          {selectedNotification.message}
                        </p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </>
            ) : (
              <CardContent className="flex-1 flex items-center justify-center">
                <div className="text-center text-muted-foreground">
                  <Bell className="h-16 w-16 mx-auto mb-4 opacity-50" />
                  <p className="text-lg">Chọn một thông báo để xem chi tiết</p>
                </div>
              </CardContent>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
