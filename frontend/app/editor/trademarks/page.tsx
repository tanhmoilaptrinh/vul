"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import ProtectedRoute from "@/components/shared/ProtectedRoute";
import LoadingSpinner from "@/components/shared/LoadingSpinner";
import { editorApi } from "@/lib/api/editor";
import { Trademark, TrademarkStatus } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { FileText, Edit, Upload, Calendar, User, Hash } from "lucide-react";

export default function EditorTrademarksPage() {
  return (
    <ProtectedRoute allowedRoles={["editor"]}>
      <EditorTrademarksContent />
    </ProtectedRoute>
  );
}

function EditorTrademarksContent() {
  const [trademarks, setTrademarks] = useState<Trademark[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedTrademark, setSelectedTrademark] = useState<Trademark | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isImageDialogOpen, setIsImageDialogOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);

  // Edit form state
  const [editForm, setEditForm] = useState({
    mark_name: "",
    owner_name: "",
    owner_contact: "",
    owner_phone: "",
    class_number: "",
    description: "",
    status: "pending" as TrademarkStatus,
    registration_date: "",
  });

  useEffect(() => {
    loadTrademarks();
  }, []);

  const loadTrademarks = async () => {
    try {
      setIsLoading(true);
      const data = await editorApi.getTrademarks();
      setTrademarks(data);
    } catch (error) {
      console.error("Failed to load trademarks:", error);
      toast.error("Failed to load trademarks");
    } finally {
      setIsLoading(false);
    }
  };

  const handleEdit = (trademark: Trademark) => {
    setSelectedTrademark(trademark);
    setEditForm({
      mark_name: trademark.mark_name,
      owner_name: trademark.owner_name,
      owner_contact: trademark.owner_contact || "",
      owner_phone: trademark.owner_phone || "",
      class_number: trademark.class_number,
      description: trademark.description || "",
      status: trademark.status,
      registration_date: trademark.registration_date || "",
    });
    setIsEditDialogOpen(true);
  };

  const handleSaveEdit = async () => {
    if (!selectedTrademark) return;

    try {
      setIsSaving(true);
      await editorApi.updateTrademark(selectedTrademark.id, editForm);
      toast.success("Trademark updated successfully");
      setIsEditDialogOpen(false);
      loadTrademarks();
    } catch (error: unknown) {
      console.error("Failed to update trademark:", error);
      const errorMessage = error && typeof error === 'object' && 'response' in error 
        ? (error as { response?: { data?: { detail?: string } } }).response?.data?.detail 
        : undefined;
      toast.error(errorMessage || "Failed to update trademark");
    } finally {
      setIsSaving(false);
    }
  };

  const handleUploadImage = (trademark: Trademark) => {
    setSelectedTrademark(trademark);
    setImageFile(null);
    setIsImageDialogOpen(true);
  };

  const handleSaveImage = async () => {
    if (!selectedTrademark || !imageFile) {
      toast.error("Please select an image file");
      return;
    }

    try {
      setIsSaving(true);
      await editorApi.uploadTrademarkImage(selectedTrademark.id, imageFile);
      toast.success("Image uploaded successfully");
      setIsImageDialogOpen(false);
      loadTrademarks();
    } catch (error: unknown) {
      console.error("Failed to upload image:", error);
      const errorMessage = error && typeof error === 'object' && 'response' in error 
        ? (error as { response?: { data?: { detail?: string } } }).response?.data?.detail 
        : undefined;
      toast.error(errorMessage || "Failed to upload image");
    } finally {
      setIsSaving(false);
    }
  };

  const getStatusColor = (status: TrademarkStatus) => {
    switch (status) {
      case "registered":
        return "bg-green-500";
      case "pending":
        return "bg-yellow-500";
      case "rejected":
        return "bg-red-500";
      case "expired":
        return "bg-gray-500";
      default:
        return "bg-blue-500";
    }
  };

  if (isLoading) {
    return <LoadingSpinner text="Loading trademarks..." />;
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">My Assigned Trademarks</h1>
        <p className="text-muted-foreground">
          Manage and edit trademarks assigned to you
        </p>
      </div>

      {trademarks.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <FileText className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <p className="text-lg font-medium mb-2">No Trademarks Assigned</p>
            <p className="text-sm text-muted-foreground">
              You don&apos;t have any trademarks assigned to you yet.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {trademarks.map((trademark) => (
            <Card key={trademark.id} className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="text-lg mb-2">{trademark.mark_name}</CardTitle>
                    <Badge className={getStatusColor(trademark.status)}>
                      {trademark.status}
                    </Badge>
                  </div>
                  {trademark.image_url && (
                    <Image
                      src={trademark.image_url}
                      alt={trademark.mark_name}
                      width={64}
                      height={64}
                      className="w-16 h-16 object-contain rounded border"
                      unoptimized
                    />
                  )}
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 text-sm mb-4">
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4 text-muted-foreground" />
                    <span className="font-medium">Owner:</span>
                    <span className="text-muted-foreground">{trademark.owner_name}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Hash className="h-4 w-4 text-muted-foreground" />
                    <span className="font-medium">Class:</span>
                    <span className="text-muted-foreground">{trademark.class_number}</span>
                  </div>
                  {trademark.registration_date && (
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                      <span className="font-medium">Registered:</span>
                      <span className="text-muted-foreground">
                        {new Date(trademark.registration_date).toLocaleDateString()}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => handleEdit(trademark)}
                  >
                    <Edit className="h-4 w-4 mr-2" />
                    Edit
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => handleUploadImage(trademark)}
                  >
                    <Upload className="h-4 w-4 mr-2" />
                    Image
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Edit Trademark Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Trademark</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="mark_name">Mark Name</Label>
                <Input
                  id="mark_name"
                  value={editForm.mark_name}
                  onChange={(e) => setEditForm({ ...editForm, mark_name: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="class_number">Class Number</Label>
                <Input
                  id="class_number"
                  value={editForm.class_number}
                  onChange={(e) => setEditForm({ ...editForm, class_number: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="owner_name">Owner Name</Label>
                <Input
                  id="owner_name"
                  value={editForm.owner_name}
                  onChange={(e) => setEditForm({ ...editForm, owner_name: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="owner_contact">Owner Contact</Label>
                <Input
                  id="owner_contact"
                  value={editForm.owner_contact}
                  onChange={(e) => setEditForm({ ...editForm, owner_contact: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="owner_phone">Owner Phone</Label>
                <Input
                  id="owner_phone"
                  value={editForm.owner_phone}
                  onChange={(e) => setEditForm({ ...editForm, owner_phone: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="status">Status</Label>
                <Select
                  value={editForm.status}
                  onValueChange={(value: TrademarkStatus) => setEditForm({ ...editForm, status: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="registered">Registered</SelectItem>
                    <SelectItem value="rejected">Rejected</SelectItem>
                    <SelectItem value="expired">Expired</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="registration_date">Registration Date</Label>
              <Input
                id="registration_date"
                type="date"
                value={editForm.registration_date}
                onChange={(e) => setEditForm({ ...editForm, registration_date: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                rows={4}
                value={editForm.description}
                onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveEdit} disabled={isSaving}>
              {isSaving ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Upload Image Dialog */}
      <Dialog open={isImageDialogOpen} onOpenChange={setIsImageDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Upload Trademark Image</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="image">Select Image</Label>
              <Input
                id="image"
                type="file"
                accept="image/*"
                onChange={(e) => setImageFile(e.target.files?.[0] || null)}
              />
              <p className="text-sm text-muted-foreground">
                Supported formats: JPG, PNG, GIF. Max size: 10MB
              </p>
            </div>
            {imageFile && (
              <div className="text-sm">
                <p className="font-medium">Selected file:</p>
                <p className="text-muted-foreground">{imageFile.name}</p>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsImageDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveImage} disabled={isSaving || !imageFile}>
              {isSaving ? "Uploading..." : "Upload Image"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
