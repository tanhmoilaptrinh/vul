"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import LoadingSpinner from "@/components/shared/LoadingSpinner";
import { adminApi } from "@/lib/api/admin";
import { Report, ReportPriority, ReportStatus, User } from "@/lib/types";
import { MessageSquare, Eye, UserPlus, AlertCircle } from "lucide-react";

export default function AdminReportsPage() {
  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <AdminReportsContent />
    </ProtectedRoute>
  );
}

function AdminReportsContent() {
  const router = useRouter();
  const [reports, setReports] = useState<Report[]>([]);
  const [totalReports, setTotalReports] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editors, setEditors] = useState<User[]>([]);

  // Form states
  const [assignedEditorId, setAssignedEditorId] = useState<string>("unassigned");
  const [priority, setPriority] = useState<ReportPriority>("medium");
  const [adminNotes, setAdminNotes] = useState("");

  useEffect(() => {
    loadReports();
    loadEditors();
  }, []);

  const loadReports = async () => {
    try {
      setIsLoading(true);
      const response = await adminApi.getReports();
      setReports(response.data);
      setTotalReports(response.total);
    } catch (error) {
      console.error("Failed to load reports:", error);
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

  const handleOpenDialog = (report: Report) => {
    setSelectedReport(report);
    setIsDialogOpen(true);
    // Pre-fill form with existing values
    setAssignedEditorId(report.assigned_editor?.toString() || "unassigned");
    setPriority(report.priority);
    setAdminNotes("");
  };

  const handleCloseDialog = () => {
    setSelectedReport(null);
    setIsDialogOpen(false);
    setAssignedEditorId("unassigned");
    setPriority("medium");
    setAdminNotes("");
  };

  const handleAssignEditor = async () => {
    if (!selectedReport) return;

    try {
      setIsSubmitting(true);
      await adminApi.updateReport(selectedReport.id, {
        assigned_editor_id: assignedEditorId !== "unassigned" ? parseInt(assignedEditorId) : undefined,
        priority,
        admin_notes: adminNotes || undefined,
      });
      alert("Report updated successfully!");
      handleCloseDialog();
      loadReports();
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
      month: "short",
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
    return <LoadingSpinner text="Loading reports..." />;
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Reports Management</h1>
        <p className="text-muted-foreground">
          View and manage client reports
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span className="flex items-center gap-2">
              <MessageSquare className="h-5 w-5" />
              All Reports ({totalReports})
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {reports.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <MessageSquare className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No reports found</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead>Trademark ID</TableHead>
                  <TableHead>Priority</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Assigned Editor</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {reports.map((report) => (
                  <TableRow key={report.id}>
                    <TableCell className="font-medium max-w-xs truncate">
                      {report.title}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">#{report.trademark_id}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={getPriorityColor(report.priority)}>
                        {report.priority}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={getStatusColor(report.status)}>
                        {report.status.replace("_", " ")}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {report.assigned_editor ? (
                        <span className="text-sm">
                          {getEditorName(report.assigned_editor)}
                        </span>
                      ) : (
                        <span className="text-sm text-muted-foreground flex items-center gap-1">
                          <AlertCircle className="h-3 w-3" />
                          Unassigned
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {formatDate(report.created_at)}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => router.push(`/admin/reports/${report.id}`)}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="default"
                          onClick={() => handleOpenDialog(report)}
                        >
                          <UserPlus className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Assign Editor Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={handleCloseDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Manage Report</DialogTitle>
            <DialogDescription>
              Assign editor and update priority for report #{selectedReport?.id}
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
            <Button onClick={handleAssignEditor} disabled={isSubmitting}>
              {isSubmitting ? "Updating..." : "Update Report"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
