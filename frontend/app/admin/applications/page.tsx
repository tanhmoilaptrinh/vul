"use client";

import { useEffect, useState } from "react";
import ProtectedRoute from "@/components/shared/ProtectedRoute";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { Trademark } from "@/lib/types";
import { getImageUrl } from "@/lib/api-client";
import { CheckCircle, XCircle, Eye, FileText } from "lucide-react";

export default function AdminApplicationsPage() {
  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <AdminApplicationsContent />
    </ProtectedRoute>
  );
}

function AdminApplicationsContent() {
  const [applications, setApplications] = useState<Trademark[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedApp, setSelectedApp] = useState<Trademark | null>(null);
  const [actionType, setActionType] = useState<"approve" | "deny" | "view" | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form states for approve
  const [orderNumber, setOrderNumber] = useState("");
  const [registrationDate, setRegistrationDate] = useState("");
  const [adminNotes, setAdminNotes] = useState("");

  // Form state for deny
  const [denyReason, setDenyReason] = useState("");

  useEffect(() => {
    loadApplications();
  }, []);

  const loadApplications = async () => {
    try {
      setIsLoading(true);
      const data = await adminApi.getApplications();
      setApplications(data);
    } catch (error) {
      console.error("Failed to load applications:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenDialog = (app: Trademark, type: "approve" | "deny" | "view") => {
    setSelectedApp(app);
    setActionType(type);
    // Reset form fields
    setOrderNumber("");
    setRegistrationDate(new Date().toISOString().split("T")[0]);
    setAdminNotes("");
    setDenyReason("");
  };

  const handleCloseDialog = () => {
    setSelectedApp(null);
    setActionType(null);
    setOrderNumber("");
    setRegistrationDate("");
    setAdminNotes("");
    setDenyReason("");
  };

  const handleApprove = async () => {
    if (!selectedApp || !orderNumber || !registrationDate) {
      alert("Please fill in all required fields");
      return;
    }

    try {
      setIsSubmitting(true);
      await adminApi.approveApplication(selectedApp.id, {
        order_number: orderNumber,
        registration_date: registrationDate,
        admin_notes: adminNotes || undefined,
      });
      alert("Application approved successfully!");
      handleCloseDialog();
      loadApplications();
    } catch (error) {
      console.error("Failed to approve application:", error);
      alert("Failed to approve application");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeny = async () => {
    if (!selectedApp || !denyReason) {
      alert("Please provide a reason for denial");
      return;
    }

    try {
      setIsSubmitting(true);
      await adminApi.denyApplication(selectedApp.id, {
        reason: denyReason,
        admin_notes: adminNotes || undefined,
      });
      alert("Application denied successfully!");
      handleCloseDialog();
      loadApplications();
    } catch (error) {
      console.error("Failed to deny application:", error);
      alert("Failed to deny application");
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  if (isLoading) {
    return <LoadingSpinner text="Loading applications..." />;
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Pending Applications</h1>
        <p className="text-muted-foreground">
          Review and approve trademark applications
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Applications ({applications.length})
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {applications.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No pending applications</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Mark Name</TableHead>
                  <TableHead>Owner</TableHead>
                  <TableHead>Class</TableHead>
                  <TableHead>Application Date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {applications.map((app) => (
                  <TableRow key={app.id}>
                    <TableCell className="font-medium">{app.mark_name}</TableCell>
                    <TableCell>{app.owner_name}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{app.class_number}</Badge>
                    </TableCell>
                    <TableCell>
                      {app.application_date
                        ? formatDate(app.application_date)
                        : "N/A"}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          app.status === "pending"
                            ? "secondary"
                            : app.status === "registered"
                            ? "default"
                            : "destructive"
                        }
                      >
                        {app.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleOpenDialog(app, "view")}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="default"
                          onClick={() => handleOpenDialog(app, "approve")}
                        >
                          <CheckCircle className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => handleOpenDialog(app, "deny")}
                        >
                          <XCircle className="h-4 w-4" />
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

      {/* View Dialog */}
      <Dialog open={actionType === "view"} onOpenChange={handleCloseDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Application Details</DialogTitle>
            <DialogDescription>
              View trademark application information
            </DialogDescription>
          </DialogHeader>
          {selectedApp && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium">Mark Name</Label>
                  <p className="text-sm mt-1">{selectedApp.mark_name}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium">Class Number</Label>
                  <p className="text-sm mt-1">{selectedApp.class_number}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium">Owner Name</Label>
                  <p className="text-sm mt-1">{selectedApp.owner_name}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium">Owner Contact</Label>
                  <p className="text-sm mt-1">{selectedApp.owner_contact || "N/A"}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium">Owner Phone</Label>
                  <p className="text-sm mt-1">{selectedApp.owner_phone || "N/A"}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium">Application Date</Label>
                  <p className="text-sm mt-1">
                    {selectedApp.application_date
                      ? formatDate(selectedApp.application_date)
                      : "N/A"}
                  </p>
                </div>
              </div>
              <div>
                <Label className="text-sm font-medium">Description</Label>
                <p className="text-sm mt-1">{selectedApp.description || "N/A"}</p>
              </div>
              {selectedApp.image_url && (
                <div>
                  <Label className="text-sm font-medium">Trademark Image</Label>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={getImageUrl(selectedApp.image_url) || ""}
                    alt={selectedApp.mark_name}
                    className="mt-2 max-w-md rounded border"
                  />
                </div>
              )}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={handleCloseDialog}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Approve Dialog */}
      <Dialog open={actionType === "approve"} onOpenChange={handleCloseDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Approve Application</DialogTitle>
            <DialogDescription>
              Approve trademark application for {selectedApp?.mark_name}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="order_number">
                Order Number <span className="text-red-500">*</span>
              </Label>
              <Input
                id="order_number"
                value={orderNumber}
                onChange={(e) => setOrderNumber(e.target.value)}
                placeholder="e.g., TM-2024-001"
              />
            </div>
            <div>
              <Label htmlFor="registration_date">
                Registration Date <span className="text-red-500">*</span>
              </Label>
              <Input
                id="registration_date"
                type="date"
                value={registrationDate}
                onChange={(e) => setRegistrationDate(e.target.value)}
              />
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
            <Button onClick={handleApprove} disabled={isSubmitting}>
              {isSubmitting ? "Approving..." : "Approve"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Deny Dialog */}
      <Dialog open={actionType === "deny"} onOpenChange={handleCloseDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Deny Application</DialogTitle>
            <DialogDescription>
              Deny trademark application for {selectedApp?.mark_name}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="deny_reason">
                Reason for Denial <span className="text-red-500">*</span>
              </Label>
              <Input
                id="deny_reason"
                value={denyReason}
                onChange={(e) => setDenyReason(e.target.value)}
                placeholder="Provide a reason..."
              />
            </div>
            <div>
              <Label htmlFor="admin_notes_deny">Admin Notes (Optional)</Label>
              <Input
                id="admin_notes_deny"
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
            <Button variant="destructive" onClick={handleDeny} disabled={isSubmitting}>
              {isSubmitting ? "Denying..." : "Deny"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
