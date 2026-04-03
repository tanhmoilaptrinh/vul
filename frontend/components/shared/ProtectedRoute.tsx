"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { UserRole } from "@/lib/types";
import LoadingSpinner from "./LoadingSpinner";

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
  redirectTo?: string;
}

export default function ProtectedRoute({
  children,
  allowedRoles,
  redirectTo = "/auth/login",
}: ProtectedRouteProps) {
  const { user, isAuthenticated, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading) {
      // Not authenticated - redirect to login
      if (!isAuthenticated) {
        router.push(redirectTo);
        return;
      }

      // Check role-based access
      if (allowedRoles && user && !allowedRoles.includes(user.role)) {
        // Redirect to appropriate dashboard based on role
        const dashboardMap: Record<UserRole, string> = {
          admin: "/admin/dashboard",
          editor: "/editor/dashboard",
          client: "/profile",
        };
        router.push(dashboardMap[user.role] || "/");
      }
    }
  }, [isAuthenticated, isLoading, user, allowedRoles, router, redirectTo]);

  // Show loading while checking auth
  if (isLoading) {
    return <LoadingSpinner text="Loading..." />;
  }

  // Not authenticated
  if (!isAuthenticated) {
    return null;
  }

  // Check role access
  if (allowedRoles && user && !allowedRoles.includes(user.role)) {
    return null;
  }

  return <>{children}</>;
}
