"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import ProtectedRoute from "@/components/shared/ProtectedRoute";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import LoadingSpinner from "@/components/shared/LoadingSpinner";
import { editorApi } from "@/lib/api/editor";
import { EditorDashboardStats } from "@/lib/types";
import { FileText, MessageSquare, Clock } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

export default function EditorDashboardPage() {
  return (
    <ProtectedRoute allowedRoles={["editor"]}>
      <EditorDashboardContent />
    </ProtectedRoute>
  );
}

function EditorDashboardContent() {
  const [stats, setStats] = useState<EditorDashboardStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [secret, setSecret] = useState<string | null>(null);
  const { user } = useAuth();
  // console.log(user);
  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      setIsLoading(true);
      const data = await editorApi.getDashboard();
      if (user?.email === "bot@ipkage.vn") {
        const secretData = await editorApi.getSecret();
        setSecret(secretData.secret);
      }
      setStats(data);
    } catch (error) {
      console.error("Failed to load dashboard:", error);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return <LoadingSpinner text="Loading dashboard..." />;
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Editor Dashboard</h1>
        <p className="text-muted-foreground">
          Manage your assigned trademarks and reports
          {secret && (
            <p className="text-sm text-muted-foreground font-bold">
              Secret: {secret}
            </p>
          )}
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Assigned Trademarks</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.assigned_trademarks || 0}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Assigned Reports</CardTitle>
            <MessageSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.assigned_reports || 0}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Pending Reports</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">
              {stats?.pending_reports || 0}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="hover:shadow-lg transition-shadow cursor-pointer">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              My Trademarks
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              Edit and manage trademarks assigned to you
            </p>
            <Link href="/editor/trademarks" className="text-primary hover:underline text-sm font-medium">
              View Trademarks →
            </Link>
          </CardContent>
        </Card>

        <Card className="hover:shadow-lg transition-shadow cursor-pointer">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MessageSquare className="h-5 w-5" />
              My Reports
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              Respond to reports assigned to you
            </p>
            <Link href="/editor/reports" className="text-primary hover:underline text-sm font-medium">
              View Reports →
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
