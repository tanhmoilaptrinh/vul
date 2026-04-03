"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import ProtectedRoute from "@/components/shared/ProtectedRoute";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import StatusBadge from "@/components/shared/StatusBadge";
import LoadingSpinner from "@/components/shared/LoadingSpinner";
import { usersApi } from "@/lib/api/users";
import { Trademark, Report, WorkspaceItemWithTrademark } from "@/lib/types";
import { User, FileText, MessageSquare, Plus, Calendar, Briefcase } from "lucide-react";

export default function ProfilePage() {
  return (
    <ProtectedRoute allowedRoles={["client", "editor", "admin"]}>
      <ProfileContent />
    </ProtectedRoute>
  );
}

function ProfileContent() {
  const { user } = useAuth();
  const [trademarks, setTrademarks] = useState<Trademark[]>([]);
  const [reports, setReports] = useState<Report[]>([]);
  const [workspace, setWorkspace] = useState<WorkspaceItemWithTrademark[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [trademarksData, reportsData, workspaceData] = await Promise.all([
        usersApi.getMyTrademarks(),
        usersApi.getMyReports(),
        usersApi.getMyWorkspace(),
      ]);
      setTrademarks(trademarksData || []);
      setReports(reportsData || []);
      setWorkspace(workspaceData || []);
    } catch (error) {
      console.error("Failed to load profile data:", error);
      setTrademarks([]);
      setReports([]);
      setWorkspace([]);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return <LoadingSpinner text="Loading profile..." />;
  }

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Profile Header */}
      <div className="bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-lg p-8 mb-8">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-3xl font-bold mb-2">{user?.name}</h1>
            <p className="text-blue-100 mb-4">{user?.email}</p>
            <div className="flex items-center gap-4">
              <Badge variant="secondary" className="bg-white/20 text-white">
                {user?.role.toUpperCase()}
              </Badge>
              {user?.phone && (
                <span className="text-sm text-blue-100">📞 {user.phone}</span>
              )}
            </div>
          </div>
          <div className="bg-white/10 p-4 rounded-lg">
            <User className="h-16 w-16" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* My Workspace */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Briefcase className="h-5 w-5" />
                  My Workspace
                </CardTitle>
                <CardDescription>
                  Trademarks you&apos;re tracking
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {workspace.length > 0 ? (
              <div className="space-y-4">
                {workspace.map((item) => (
                  <div
                    key={item.id}
                    className="border rounded-lg p-4 hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex items-start justify-between mb-2">
                      <h3 className="font-semibold text-sm">{item.trademark.mark_name}</h3>
                      <StatusBadge status={item.trademark.status} type="trademark" />
                    </div>
                    <p className="text-xs text-muted-foreground mb-2">
                      Owner: {item.trademark.owner_name}
                    </p>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground mb-3">
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        Added {new Date(item.added_at).toLocaleDateString()}
                      </span>
                    </div>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" asChild className="flex-1">
                        <Link href={`/trademarks/${item.trademark.id}`}>View</Link>
                      </Button>
                      <Button variant="outline" size="sm" asChild className="flex-1">
                        <Link href={`/profile/create-report?trademark_id=${item.trademark.id}`}>
                          Open Report
                        </Link>
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <Briefcase className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
                <p className="text-muted-foreground text-sm mb-4">
                  No trademarks in workspace yet
                </p>
                <p className="text-xs text-muted-foreground">
                  Browse trademarks and click &quot;Add to Workspace&quot; to track them
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* My Trademarks */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  My Trademarks
                </CardTitle>
                <CardDescription>
                  {user?.role === "client" && `You can register up to 2 trademarks (${trademarks.length}/2)`}
                </CardDescription>
              </div>
              {user?.role === "client" && trademarks.length < 2 && (
                <Button asChild size="sm">
                  <Link href="/profile/register">
                    <Plus className="h-4 w-4 mr-2" />
                    Register
                  </Link>
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {trademarks.length > 0 ? (
              <div className="space-y-4">
                {trademarks.map((trademark) => (
                  <div
                    key={trademark.id}
                    className="border rounded-lg p-4 hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex items-start justify-between mb-2">
                      <h3 className="font-semibold">{trademark.mark_name}</h3>
                      <StatusBadge status={trademark.status} type="trademark" />
                    </div>
                    <p className="text-sm text-muted-foreground mb-2">
                      Owner: {trademark.owner_name}
                    </p>
                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {new Date(trademark.created_at).toLocaleDateString()}
                      </span>
                      {trademark.order_number && (
                        <span>Order: {trademark.order_number}</span>
                      )}
                    </div>
                    <div className="mt-3">
                      <Button variant="outline" size="sm" asChild>
                        <Link href={`/trademarks/${trademark.id}`}>View Details</Link>
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
                <p className="text-muted-foreground mb-4">
                  No trademarks registered yet
                </p>
                {user?.role === "client" && (
                  <Button asChild>
                    <Link href="/profile/register">Register Your First Trademark</Link>
                  </Button>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* My Reports */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <MessageSquare className="h-5 w-5" />
                  My Reports
                </CardTitle>
                <CardDescription>
                  Feedback and communication with editors
                </CardDescription>
              </div>
              {user?.role === "client" && (
                <Button asChild size="sm" variant="outline">
                  <Link href="/profile/create-report">
                    <Plus className="h-4 w-4 mr-2" />
                    Create
                  </Link>
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {reports.length > 0 ? (
              <div className="space-y-4">
                {reports.map((report) => (
                  <div
                    key={report.id}
                    className="border rounded-lg p-4 hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <h3 className="font-semibold text-sm">{report.title}</h3>
                        <p className="text-xs text-muted-foreground mt-1">ID: {report.id}</p>
                      </div>
                      <StatusBadge status={report.status} type="report" />
                    </div>
                    <p className="text-xs text-muted-foreground line-clamp-2 mb-2">
                      {report.content}
                    </p>
                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {new Date(report.created_at).toLocaleDateString()}
                      </span>
                      <Badge variant="outline" className="text-xs">
                        {report.priority}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <MessageSquare className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
                <p className="text-muted-foreground mb-4">No reports submitted yet</p>
                {user?.role === "client" && (
                  <Button asChild variant="outline">
                    <Link href="/profile/create-report">Create Your First Report</Link>
                  </Button>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
