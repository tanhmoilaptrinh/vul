"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import ProtectedRoute from "@/components/shared/ProtectedRoute";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import LoadingSpinner from "@/components/shared/LoadingSpinner";
import { adminApi } from "@/lib/api/admin";
import { Report, ReportPriority, ReportStatus, User } from "@/lib/types";
import {
  ArrowLeft,
  MessageSquare,
  UserPlus,
  AlertCircle,
  Calendar,
  User as UserIcon,
  FileText,
  CheckCircle,
} from "lucide-react";

export default function ReportDetailPage() {
  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <ReportDetailContent />
    </ProtectedRoute>
  );
}

function ReportDetailContent() {
  const params = useParams();
  const router = useRouter();
  const reportId = parseInt(params.id as string);

  const [report, setReport] = useState<Report | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editors, setEditors] = useState<User[]>([]);

  // Form states
  const [assignedEditorId, setAssignedEditorId] = useState<string>("unassigned");
  const [priority, setPriority] = useState<ReportPriority>("medium");
  const [adminNotes, setAdminNotes] = useState("");

  useEffect(() => {
    if (reportId) {
      loadReport();
      loadEditors();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reportId]);

  const loadReport = async () => {
    try {
      setIsLoading(true);
      const data = await adminApi.getReportDetail(reportId);
      setReport(data);
      // Pre-fill form with existing values
      setAssignedEditorId(data.assigned_editor?.toString() || "unassigned");
      setPriority(data.priority);
    } catch (error) {
      console.error("Failed to load report:", error);
      alert("Failed to load report. It may not exist.");
      router.push("/admin/reports");
    } finally {
      setIsLoading(false);
    }
  };

  const loadEditors = async () => {
    try {
      const users = await adminApi.getUsers();
      const editorUsers = users.filter(
        (user) => user.role === "editor" || user.role === "admin"
      );
      setEditors(editorUsers);
    } catch (error) {
      console.error("Failed to load editors:", error);
    }
  };

  const handleOpenDialog = () => {
    setIsDialogOpen(true);
    setAdminNotes("");
  };

  const handleCloseDialog = () => {
    setIsDialogOpen(false);
    setAdminNotes("");
  };

  const handleUpdateReport = async () => {
    if (!report) return;

    try {
      setIsSubmitting(true);
      await adminApi.updateReport(report.id, {
        assigned_editor_id: assignedEditorId !== "unassigned" ? parseInt(assignedEditorId) : undefined,
        priority,
      });
      alert("Report updated successfully!");
      handleCloseDialog();
      loadReport();
    } catch (error) {
      console.error("Failed to update report:", error);
      alert("Failed to update report");
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getPriorityColor = (priority: ReportPriority) => {
    switch (priority) {
      case "high":
        return "destructive";
      case "medium":
        return "secondary";
      case "low":
        return "outline";
      default:
        return "outline";
    }
  };

  const getStatusColor = (status: ReportStatus) => {
    switch (status) {
      case "open":
        return "secondary";
      case "in_progress":
        return "default";
      case "resolved":
        return "outline";
      case "rejected":
        return "destructive";
      default:
        return "outline";
    }
  };

  const getEditorName = (editorId?: number) => {
    if (!editorId) return "Unassigned";
    const editor = editors.find((e) => e.id === editorId);
    return editor ? editor.name : `Editor #${editorId}`;
  };

  if (isLoading) {
    return <LoadingSpinner text="Loading report details..." />;
  }

  if (!report) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center py-12">
          <AlertCircle className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
          <h2 className="text-2xl font-bold mb-2">Report Not Found</h2>
          <p className="text-muted-foreground mb-4">
            The report you&apos;re looking for doesn&apos;t exist.
          </p>
          <Button onClick={() => router.push("/admin/reports")}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Reports
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-6">
        <Button
          variant="ghost"
          onClick={() => router.push("/admin/reports")}
          className="mb-4"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Reports
        </Button>
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-3xl font-bold mb-2">Report #{report.id}</h1>
            <p className="text-muted-foreground">{report.title}</p>
          </div>
          <Button onClick={handleOpenDialog}>
            <UserPlus className="h-4 w-4 mr-2" />
            Manage Report
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Report Content */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageSquare className="h-5 w-5" />
                Report Content
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label className="text-sm font-medium text-muted-foreground">
                  Title
                </Label>
                <p className="text-base mt-1 font-medium">{report.title}</p>
              </div>
              <Separator />
              <div>
                <Label className="text-sm font-medium text-muted-foreground">
                  Content
                </Label>
                <p className="text-base mt-2 whitespace-pre-wrap leading-relaxed">
                  {report.content}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Response Section */}
          {report.response && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CheckCircle className="h-5 w-5 text-green-600" />
                  Editor Response
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-base whitespace-pre-wrap leading-relaxed">
                  {report.response}
                </p>
              </CardContent>
            </Card>
          )}

          {/* Resolution Notes */}
          {report.resolution_notes && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Resolution Notes
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-base whitespace-pre-wrap leading-relaxed">
                  {report.resolution_notes}
                </p>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Status Card */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Report Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label className="text-sm font-medium text-muted-foreground">
                  Status
                </Label>
                <div className="mt-1">
                  <Badge variant={getStatusColor(report.status)} className="text-sm">
                    {report.status.replace("_", " ").toUpperCase()}
                  </Badge>
                </div>
              </div>
              <Separator />
              <div>
                <Label className="text-sm font-medium text-muted-foreground">
                  Priority
                </Label>
                <div className="mt-1">
                  <Badge variant={getPriorityColor(report.priority)} className="text-sm">
                    {report.priority.toUpperCase()}
                  </Badge>
                </div>
              </div>
              <Separator />
              <div>
                <Label className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <UserIcon className="h-4 w-4" />
                  Assigned Editor
                </Label>
                <p className="text-sm mt-1">
                  {report.assigned_editor ? (
                    <span className="font-medium">
                      {getEditorName(report.assigned_editor)}
                    </span>
                  ) : (
                    <span className="text-muted-foreground flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      Unassigned
                    </span>
                  )}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Details Card */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label className="text-sm font-medium text-muted-foreground">
                  Report ID
                </Label>
                <p className="text-sm mt-1 font-mono">#{report.id}</p>
              </div>
              <Separator />
              <div>
                <Label className="text-sm font-medium text-muted-foreground">
                  Trademark ID
                </Label>
                <p className="text-sm mt-1">
                  <Badge variant="outline">#{report.trademark_id}</Badge>
                </p>
              </div>
              <Separator />
              <div>
                <Label className="text-sm font-medium text-muted-foreground">
                  User ID
                </Label>
                <p className="text-sm mt-1 font-mono">#{report.user_id}</p>
              </div>
              <Separator />
              <div>
                <Label className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  Created At
                </Label>
                <p className="text-sm mt-1">{formatDate(report.created_at)}</p>
              </div>
              <Separator />
              <div>
                <Label className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  Updated At
                </Label>
                <p className="text-sm mt-1">{formatDate(report.updated_at)}</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Manage Report Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={handleCloseDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Manage Report</DialogTitle>
            <DialogDescription>
              Assign editor and update priority for report #{report.id}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="assigned_editor">Assign Editor</Label>
              <Select value={assignedEditorId} onValueChange={setAssignedEditorId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select an editor" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="unassigned">Unassigned</SelectItem>
                  {editors.map((editor) => (
                    <SelectItem key={editor.id} value={editor.id.toString()}>
                      {editor.name} ({editor.email})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="priority">Priority</Label>
              <Select
                value={priority}
                onValueChange={(value) => setPriority(value as ReportPriority)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="admin_notes">Admin Notes (Optional)</Label>
              <Input
                id="admin_notes"
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
                placeholder="Internal notes..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={handleCloseDialog} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button onClick={handleUpdateReport} disabled={isSubmitting}>
              {isSubmitting ? "Updating..." : "Update Report"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
