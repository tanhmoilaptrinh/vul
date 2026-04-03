"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import ProtectedRoute from "@/components/shared/ProtectedRoute";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
import { editorApi } from "@/lib/api/editor";
import { Report, ReportPriority, ReportStatus } from "@/lib/types";
import {
  ArrowLeft,
  MessageSquare,
  AlertCircle,
  Calendar,
  FileText,
  CheckCircle,
  Edit,
} from "lucide-react";
import { toast } from "sonner";

export default function EditorReportDetailPage() {
  return (
    <ProtectedRoute allowedRoles={["editor"]}>
      <EditorReportDetailContent />
    </ProtectedRoute>
  );
}

function EditorReportDetailContent() {
  const params = useParams();
  const router = useRouter();
  const reportId = parseInt(params.id as string);

  const [report, setReport] = useState<Report | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form states
  const [status, setStatus] = useState<ReportStatus>("in_progress");
  const [response, setResponse] = useState("");
  const [resolutionNotes, setResolutionNotes] = useState("");

  useEffect(() => {
    if (reportId) {
      loadReport();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reportId]);

  const loadReport = async () => {
    try {
      setIsLoading(true);
      const data = await editorApi.getReportDetail(reportId);
      setReport(data);
      // Pre-fill form with existing values
      setStatus(data.status);
      setResponse(data.response || "");
      setResolutionNotes(data.resolution_notes || "");
    } catch (error: unknown) {
      console.error("Failed to load report:", error);
      const errorMessage = error && typeof error === 'object' && 'response' in error 
        ? (error as { response?: { data?: { detail?: string } } }).response?.data?.detail 
        : undefined;
      toast.error(errorMessage || "Failed to load report. You may not have access.");
      router.push("/editor/reports");
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenDialog = () => {
    setIsDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setIsDialogOpen(false);
  };

  const handleUpdateReport = async () => {
    if (!report) return;

    if (!response.trim()) {
      toast.error("Please provide a response");
      return;
    }

    try {
      setIsSubmitting(true);
      await editorApi.updateReport(report.id, {
        status,
        response,
        resolution_notes: resolutionNotes,
      });
      toast.success("Report updated successfully!");
      handleCloseDialog();
      loadReport();
    } catch (error: unknown) {
      console.error("Failed to update report:", error);
      const errorMessage = error && typeof error === 'object' && 'response' in error 
        ? (error as { response?: { data?: { detail?: string } } }).response?.data?.detail 
        : undefined;
      toast.error(errorMessage || "Failed to update report");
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
            The report you&apos;re looking for doesn&apos;t exist or you don&apos;t have access to it.
          </p>
          <Button onClick={() => router.push("/editor/reports")}>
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
          onClick={() => router.push("/editor/reports")}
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
            <Edit className="h-4 w-4 mr-2" />
            {report.response ? "Update Response" : "Respond"}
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
                <div 
                  className="text-base mt-2 whitespace-pre-wrap leading-relaxed"
                  dangerouslySetInnerHTML={{ __html: report.content }}
                />
              </div>
            </CardContent>
          </Card>

          {/* Response Section */}
          {report.response && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CheckCircle className="h-5 w-5 text-green-600" />
                  Your Response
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

      {/* Response Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={handleCloseDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Respond to Report</DialogTitle>
            <DialogDescription>
              Update status and provide response for report #{report.id}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {/* Status Selection */}
            <div>
              <Label htmlFor="status">Report Status</Label>
              <Select
                value={status}
                onValueChange={(value) => setStatus(value as ReportStatus)}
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
            <div>
              <Label htmlFor="response">Response to Client *</Label>
              <Textarea
                id="response"
                rows={5}
                placeholder="Enter your response to the client..."
                value={response}
                onChange={(e) => setResponse(e.target.value)}
              />
              <p className="text-xs text-muted-foreground mt-1">
                This message will be visible to the client
              </p>
            </div>

            {/* Resolution Notes */}
            <div>
              <Label htmlFor="resolution_notes">Internal Resolution Notes</Label>
              <Textarea
                id="resolution_notes"
                rows={3}
                placeholder="Add internal notes about the resolution (optional)..."
                value={resolutionNotes}
                onChange={(e) => setResolutionNotes(e.target.value)}
              />
              <p className="text-xs text-muted-foreground mt-1">
                These notes are for internal use only
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={handleCloseDialog} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button onClick={handleUpdateReport} disabled={isSubmitting}>
              {isSubmitting ? "Saving..." : "Save Response"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
