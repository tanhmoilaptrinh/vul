"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import ProtectedRoute from "@/components/shared/ProtectedRoute";
import LoadingSpinner from "@/components/shared/LoadingSpinner";
import { editorApi } from "@/lib/api/editor";
import { Report, ReportStatus, ReportPriority } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { MessageSquare, AlertCircle, Clock, CheckCircle, XCircle, Calendar, Eye } from "lucide-react";

export default function EditorReportsPage() {
  return (
    <ProtectedRoute allowedRoles={["editor"]}>
      <EditorReportsContent />
    </ProtectedRoute>
  );
}

function EditorReportsContent() {
  const router = useRouter();
  const [reports, setReports] = useState<Report[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);
  const [isResponseDialogOpen, setIsResponseDialogOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Response form state
  const [responseForm, setResponseForm] = useState({
    status: "in_progress" as ReportStatus,
    response: "",
    resolution_notes: "",
  });

  useEffect(() => {
    loadReports();
  }, []);

  const loadReports = async () => {
    try {
      setIsLoading(true);
      const data = await editorApi.getReports();
      setReports(data);
    } catch (error) {
      console.error("Failed to load reports:", error);
      toast.error("Failed to load reports");
    } finally {
      setIsLoading(false);
    }
  };

  const handleRespond = (report: Report) => {
    setSelectedReport(report);
    setResponseForm({
      status: report.status,
      response: report.response || "",
      resolution_notes: report.resolution_notes || "",
    });
    setIsResponseDialogOpen(true);
  };

  const handleSaveResponse = async () => {
    if (!selectedReport) return;

    if (!responseForm.response.trim()) {
      toast.error("Please provide a response");
      return;
    }

    try {
      setIsSaving(true);
      await editorApi.updateReport(selectedReport.id, responseForm);
      toast.success("Report updated successfully");
      setIsResponseDialogOpen(false);
      loadReports();
    } catch (error: unknown) {
      console.error("Failed to update report:", error);
      const errorMessage = error && typeof error === 'object' && 'response' in error 
        ? (error as { response?: { data?: { detail?: string } } }).response?.data?.detail 
        : undefined;
      toast.error(errorMessage || "Failed to update report");
    } finally {
      setIsSaving(false);
    }
  };

  const getPriorityColor = (priority: ReportPriority) => {
    switch (priority) {
      case "high":
        return "bg-red-500";
      case "medium":
        return "bg-yellow-500";
      case "low":
        return "bg-blue-500";
      default:
        return "bg-gray-500";
    }
  };

  const getStatusColor = (status: ReportStatus) => {
    switch (status) {
      case "resolved":
        return "bg-green-500";
      case "in_progress":
        return "bg-blue-500";
      case "rejected":
        return "bg-red-500";
      case "open":
        return "bg-yellow-500";
      default:
        return "bg-gray-500";
    }
  };

  const getStatusIcon = (status: ReportStatus) => {
    switch (status) {
      case "resolved":
        return <CheckCircle className="h-4 w-4" />;
      case "in_progress":
        return <Clock className="h-4 w-4" />;
      case "rejected":
        return <XCircle className="h-4 w-4" />;
      case "open":
        return <AlertCircle className="h-4 w-4" />;
      default:
        return <MessageSquare className="h-4 w-4" />;
    }
  };

  if (isLoading) {
    return <LoadingSpinner text="Loading reports..." />;
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">My Assigned Reports</h1>
        <p className="text-muted-foreground">
          Respond to client reports assigned to you
        </p>
      </div>

      {reports.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <MessageSquare className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <p className="text-lg font-medium mb-2">No Reports Assigned</p>
            <p className="text-sm text-muted-foreground">
              You don&apos;t have any reports assigned to you yet.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {reports.map((report) => (
            <Card key={report.id} className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <CardTitle className="text-lg">{report.title}</CardTitle>
                      <Badge className={getPriorityColor(report.priority)}>
                        {report.priority}
                      </Badge>
                      <Badge className={getStatusColor(report.status)} variant="outline">
                        <span className="flex items-center gap-1">
                          {getStatusIcon(report.status)}
                          {report.status}
                        </span>
                      </Badge>
                    </div>
                    <CardDescription className="flex items-center gap-2">
                      <Calendar className="h-3 w-3" />
                      Created: {new Date(report.created_at).toLocaleString()}
                    </CardDescription>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => router.push(`/editor/reports/${report.id}`)}
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                    <Button
                      variant={report.status === "open" ? "default" : "outline"}
                      size="sm"
                      onClick={() => handleRespond(report)}
                    >
                      {report.response ? "Update Response" : "Respond"}
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <p className="text-sm font-medium mb-1">Report Content:</p>
                    <div 
                      className="text-sm text-muted-foreground bg-muted p-3 rounded-md"
                      dangerouslySetInnerHTML={{ __html: report.content }}
                    />
                  </div>

                  {report.response && (
                    <div>
                      <p className="text-sm font-medium mb-1 text-green-600">Your Response:</p>
                      <p className="text-sm text-muted-foreground bg-green-50 dark:bg-green-950 p-3 rounded-md border border-green-200 dark:border-green-800">
                        {report.response}
                      </p>
                    </div>
                  )}

                  {report.resolution_notes && (
                    <div>
                      <p className="text-sm font-medium mb-1">Resolution Notes:</p>
                      <p className="text-sm text-muted-foreground bg-muted p-3 rounded-md">
                        {report.resolution_notes}
                      </p>
                    </div>
                  )}

                  <div className="flex items-center gap-4 text-xs text-muted-foreground">
                    <span>Report ID: #{report.id}</span>
                    <span>Trademark ID: #{report.trademark_id}</span>
                    <span>User ID: #{report.user_id}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Response Dialog */}
      <Dialog open={isResponseDialogOpen} onOpenChange={setIsResponseDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Respond to Report</DialogTitle>
          </DialogHeader>
          
          {selectedReport && (
            <div className="space-y-4">
              {/* Report Summary */}
              <div className="bg-muted p-4 rounded-md space-y-2">
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold">{selectedReport.title}</h3>
                  <Badge className={getPriorityColor(selectedReport.priority)}>
                    {selectedReport.priority}
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground">{selectedReport.content}</p>
              </div>

              {/* Status Selection */}
              <div className="space-y-2">
                <Label htmlFor="status">Report Status</Label>
                <Select
                  value={responseForm.status}
                  onValueChange={(value: ReportStatus) => 
                    setResponseForm({ ...responseForm, status: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="open">Open</SelectItem>
                    <SelectItem value="in_progress">In Progress</SelectItem>
                    <SelectItem value="resolved">Resolved</SelectItem>
                    <SelectItem value="rejected">Rejected</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Response */}
              <div className="space-y-2">
                <Label htmlFor="response">Response to Client *</Label>
                <Textarea
                  id="response"
                  rows={5}
                  placeholder="Enter your response to the client..."
                  value={responseForm.response}
                  onChange={(e) => 
                    setResponseForm({ ...responseForm, response: e.target.value })
                  }
                />
                <p className="text-xs text-muted-foreground">
                  This message will be visible to the client
                </p>
              </div>

              {/* Resolution Notes */}
              <div className="space-y-2">
                <Label htmlFor="resolution_notes">Internal Resolution Notes</Label>
                <Textarea
                  id="resolution_notes"
                  rows={3}
                  placeholder="Add internal notes about the resolution (optional)..."
                  value={responseForm.resolution_notes}
                  onChange={(e) => 
                    setResponseForm({ ...responseForm, resolution_notes: e.target.value })
                  }
                />
                <p className="text-xs text-muted-foreground">
                  These notes are for internal use only
                </p>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsResponseDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveResponse} disabled={isSaving}>
              {isSaving ? "Saving..." : "Save Response"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
