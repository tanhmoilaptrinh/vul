"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import ProtectedRoute from "@/components/shared/ProtectedRoute";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import LoadingSpinner from "@/components/shared/LoadingSpinner";
import apiClient from "@/lib/api-client";
import { usersApi } from "@/lib/api/users";
import { WorkspaceItemWithTrademark, ReportPriority } from "@/lib/types";
import { MessageSquare, AlertCircle } from "lucide-react";

export default function CreateReportPage() {
  return (
    <ProtectedRoute allowedRoles={["client", "editor", "admin"]}>
      <CreateReportContent />
    </ProtectedRoute>
  );
}

function CreateReportContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [workspace, setWorkspace] = useState<WorkspaceItemWithTrademark[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [formData, setFormData] = useState({
    trademark_id: searchParams.get("trademark_id") || "",
    title: "",
    content: "",
    priority: "medium" as ReportPriority,
  });

  useEffect(() => {
    loadWorkspace();
  }, []);

  const loadWorkspace = async () => {
    try {
      setIsLoading(true);
      const workspaceData = await usersApi.getMyWorkspace();
      setWorkspace(workspaceData || []);
    } catch (error) {
      console.error("Failed to load workspace:", error);
      setWorkspace([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!formData.trademark_id) {
      setError("Please select a trademark");
      return;
    }

    if (!formData.title.trim()) {
      setError("Please enter a title");
      return;
    }

    if (!formData.content.trim()) {
      setError("Please enter content");
      return;
    }

    try {
      setIsSubmitting(true);
      await apiClient.post("/api/reports", {
        trademark_id: parseInt(formData.trademark_id),
        title: formData.title,
        content: formData.content,
        priority: formData.priority,
      });

      router.push("/profile");
    } catch (error: unknown) {
      console.error("Failed to create report:", error);
      const err = error as { response?: { data?: { detail?: string } } };
      setError(err.response?.data?.detail || "Failed to create report. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return <LoadingSpinner text="Loading..." />;
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-2xl">
      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-2 flex items-center gap-2">
          <MessageSquare className="h-8 w-8" />
          Open a Report
        </h1>
        <p className="text-muted-foreground">
          Submit feedback or questions about a trademark from your workspace
        </p>
      </div>

      {workspace.length === 0 ? (
        <Card>
          <CardContent className="py-12">
            <div className="text-center">
              <AlertCircle className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No Trademarks in Workspace</h3>
              <p className="text-muted-foreground mb-4">
                You need to add trademarks to your workspace before creating a report.
              </p>
              <Button onClick={() => router.push("/search")}>
                Browse Trademarks
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Report Details</CardTitle>
            <CardDescription>
              Select a trademark from your workspace and describe your concern
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {error && (
                <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg">
                  {error}
                </div>
              )}

              {/* Trademark Selection */}
              <div className="space-y-2">
                <Label htmlFor="trademark_id">Select Trademark *</Label>
                <Select
                  value={formData.trademark_id}
                  onValueChange={(value) =>
                    setFormData({ ...formData, trademark_id: value })
                  }
                >
                  <SelectTrigger id="trademark_id">
                    <SelectValue placeholder="Choose a trademark from your workspace" />
                  </SelectTrigger>
                  <SelectContent>
                    {workspace.map((item) => (
                      <SelectItem key={item.trademark.id} value={item.trademark.id.toString()}>
                        {item.trademark.mark_name} - {item.trademark.owner_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Title */}
              <div className="space-y-2">
                <Label htmlFor="title">Report Title *</Label>
                <Input
                  id="title"
                  placeholder="Brief summary of your concern"
                  value={formData.title}
                  onChange={(e) =>
                    setFormData({ ...formData, title: e.target.value })
                  }
                  maxLength={255}
                  required
                />
              </div>

              {/* Priority */}
              <div className="space-y-2">
                <Label htmlFor="priority">Priority *</Label>
                <Select
                  value={formData.priority}
                  onValueChange={(value: ReportPriority) =>
                    setFormData({ ...formData, priority: value })
                  }
                >
                  <SelectTrigger id="priority">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Content */}
              <div className="space-y-2">
                <Label htmlFor="content">Description *</Label>
                <Textarea
                  id="content"
                  placeholder="Provide detailed information about your concern or question..."
                  value={formData.content}
                  onChange={(e) =>
                    setFormData({ ...formData, content: e.target.value })
                  }
                  rows={8}
                  required
                />
              </div>

              {/* Actions */}
              <div className="flex gap-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => router.push("/profile")}
                  disabled={isSubmitting}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isSubmitting} className="flex-1">
                  {isSubmitting ? "Submitting..." : "Submit Report"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
