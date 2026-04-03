"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import ProtectedRoute from "@/components/shared/ProtectedRoute";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import LoadingSpinner from "@/components/shared/LoadingSpinner";
import apiClient from "@/lib/api-client";
import { usersApi } from "@/lib/api/users";
import { trademarksApi } from "@/lib/api/trademarks";
import { FileText, Upload, Link as LinkIcon, AlertCircle, File as FileIcon, X } from "lucide-react";

export default function RegisterTrademarkPage() {
  return (
    <ProtectedRoute allowedRoles={["client"]}>
      <RegisterTrademarkContent />
    </ProtectedRoute>
  );
}

function RegisterTrademarkContent() {
  const router = useRouter();
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [trademarkCount, setTrademarkCount] = useState(0);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [documents, setDocuments] = useState<File[]>([]);

  const [formData, setFormData] = useState({
    mark_name: "",
    owner_name: "",
    owner_contact: "",
    owner_phone: "",
    class_number: "",
    description: "",
    image_source: "url" as "url" | "file",
    image_url: "",
    image_file: "",
    documents: [] as File[],
  });

  useEffect(() => {
    checkTrademarkLimit();
  }, []);

  useEffect(() => {
    if (user) {
      setFormData((prev) => ({
        ...prev,
        owner_name: user.name || "",
        owner_contact: user.email || "",
        owner_phone: user.phone || "",
      }));
    }
  }, [user]);

  const checkTrademarkLimit = async () => {
    try {
      setIsLoading(true);
      const trademarks = await usersApi.getMyTrademarks();
      setTrademarkCount(trademarks?.length || 0);
      
      if (trademarks && trademarks.length >= 2) {
        setError("You have reached the maximum limit of 2 trademarks. Contact admin to upgrade.");
      }
    } catch (error) {
      console.error("Failed to check trademark limit:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleImageSourceChange = (value: "url" | "file") => {
    setFormData({ ...formData, image_source: value, image_url: "", image_file: "" });
    setImagePreview(null);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith("image/")) {
      setError("Please upload a valid image file");
      return;
    }

    // Validate file size (5MB max)
    if (file.size > 5 * 1024 * 1024) {
      setError("Image size must be less than 5MB");
      return;
    }

    // Convert to base64
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = reader.result as string;
      setFormData({ ...formData, image_file: base64String });
      setImagePreview(base64String);
      setError("");
    };
    reader.readAsDataURL(file);
  };

  const handleDocumentUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    const newFiles = Array.from(files);
    const validFiles: File[] = [];
    const errors: string[] = [];

    // Allowed file types
    const allowedTypes = [
      "application/pdf",
      "image/png",
      "image/jpeg",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/msword",
      "text/plain",
    ];

    newFiles.forEach((file) => {
      // Validate file type
      if (!allowedTypes.includes(file.type)) {
        errors.push(`${file.name}: Invalid file type`);
        return;
      }

      // Validate file size (10MB max)
      if (file.size > 10 * 1024 * 1024) {
        errors.push(`${file.name}: File too large (max 10MB)`);
        return;
      }

      validFiles.push(file);
    });

    if (errors.length > 0) {
      setError(errors.join(", "));
    } else {
      setError("");
    }

    setDocuments([...documents, ...validFiles]);
    setFormData({ ...formData, documents: [...documents, ...validFiles] });
  };

  const removeDocument = (index: number) => {
    const newDocuments = documents.filter((_, i) => i !== index);
    setDocuments(newDocuments);
    setFormData({ ...formData, documents: newDocuments });
  };

  const handleImageUrlChange = (url: string) => {
    setFormData({ ...formData, image_url: url });
    if (url) {
      setImagePreview(url);
    } else {
      setImagePreview(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    // Validation
    if (!formData.mark_name.trim()) {
      setError("Please enter trademark name");
      return;
    }

    if (!formData.owner_name.trim()) {
      setError("Please enter owner name");
      return;
    }

    if (formData.image_source === "url" && !formData.image_url.trim()) {
      setError("Please enter image URL");
      return;
    }

    if (formData.image_source === "file" && !formData.image_file) {
      setError("Please upload an image file");
      return;
    }

    try {
      setIsSubmitting(true);
      const response = await apiClient.post("/api/trademarks/register", {
        mark_name: formData.mark_name,
        owner_name: formData.owner_name,
        owner_contact: formData.owner_contact || null,
        owner_phone: formData.owner_phone || null,
        class_number: formData.class_number || null,
        description: formData.description || null,
        image_source: formData.image_source,
        image_url: formData.image_source === "url" ? formData.image_url : null,
        image_file: formData.image_source === "file" ? formData.image_file : null,
      });

      // Upload documents if any
      if (documents.length > 0) {
        try {
          await trademarksApi.uploadDocuments(response.data.id, documents);
        } catch (docError: unknown) {
          console.error("Failed to upload documents:", docError);
          // Continue to profile even if document upload fails
          setError("Trademark registered, but some documents failed to upload.");
        }
      }

      router.push("/profile");
    } catch (error: unknown) {
      console.error("Failed to register trademark:", error);
      const err = error as { response?: { data?: { detail?: string } } };
      setError(err.response?.data?.detail || "Failed to register trademark. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return <LoadingSpinner text="Loading..." />;
  }

  if (trademarkCount >= 2) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-2xl">
        <Card>
          <CardContent className="py-12">
            <div className="text-center">
              <AlertCircle className="h-12 w-12 mx-auto text-red-500 mb-4" />
              <h3 className="text-lg font-semibold mb-2">Trademark Limit Reached</h3>
              <p className="text-muted-foreground mb-4">
                You have registered the maximum of 2 trademarks allowed for your account.
              </p>
              <p className="text-sm text-muted-foreground mb-6">
                Please contact an administrator to upgrade your account if you need to register more trademarks.
              </p>
              <Button onClick={() => router.push("/profile")}>
                Back to Profile
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-3xl">
      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-2 flex items-center gap-2">
          <FileText className="h-8 w-8" />
          Register Trademark
        </h1>
        <p className="text-muted-foreground">
          Submit a new trademark application ({trademarkCount}/2 trademarks registered)
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Trademark Application</CardTitle>
          <CardDescription>
            Fill in the details below to register your trademark
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg flex items-start gap-2">
                <AlertCircle className="h-5 w-5 flex-shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* Trademark Name */}
            <div className="space-y-2">
              <Label htmlFor="mark_name">Trademark Name *</Label>
              <Input
                id="mark_name"
                placeholder="Enter your trademark name"
                value={formData.mark_name ?? ""}
                onChange={(e) =>
                  setFormData({ ...formData, mark_name: e.target.value })
                }
                maxLength={255}
                required
              />
            </div>

            {/* Owner Information */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="owner_name">Owner Name *</Label>
                <Input
                  id="owner_name"
                  placeholder="Full name or company name"
                  value={formData.owner_name ?? ""}
                  onChange={(e) =>
                    setFormData({ ...formData, owner_name: e.target.value })
                  }
                  maxLength={255}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="owner_contact">Contact Email</Label>
                <Input
                  id="owner_contact"
                  type="email"
                  placeholder="contact@example.com"
                  value={formData.owner_contact ?? ""}
                  onChange={(e) =>
                    setFormData({ ...formData, owner_contact: e.target.value })
                  }
                  maxLength={255}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="owner_phone">Phone Number</Label>
                <Input
                  id="owner_phone"
                  type="tel"
                  placeholder="+1234567890"
                  value={formData.owner_phone ?? ""}
                  onChange={(e) =>
                    setFormData({ ...formData, owner_phone: e.target.value })
                  }
                  maxLength={50}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="class_number">Trademark Class</Label>
                <Input
                  id="class_number"
                  placeholder="e.g., Class 25"
                  value={formData.class_number ?? ""}
                  onChange={(e) =>
                    setFormData({ ...formData, class_number: e.target.value })
                  }
                  maxLength={50}
                />
              </div>
            </div>

            {/* Description */}
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                placeholder="Describe your trademark, its purpose, and what it represents..."
                value={formData.description ?? ""}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                rows={4}
              />
            </div>

            {/* Image Upload */}
            <div className="space-y-4">
              <Label>Trademark Image *</Label>
              <RadioGroup
                value={formData.image_source}
                onValueChange={handleImageSourceChange}
                className="flex gap-4"
              >
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="url" id="url" />
                  <Label htmlFor="url" className="cursor-pointer font-normal">
                    <LinkIcon className="h-4 w-4 inline mr-1" />
                    Image URL
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="file" id="file" />
                  <Label htmlFor="file" className="cursor-pointer font-normal">
                    <Upload className="h-4 w-4 inline mr-1" />
                    Upload File
                  </Label>
                </div>
              </RadioGroup>

              {formData.image_source === "url" ? (
                <div className="space-y-2">
                  <Input
                    type="url"
                    placeholder="https://example.com/image.jpg"
                    value={formData.image_url ?? ""}
                    onChange={(e) => handleImageUrlChange(e.target.value)}
                    required
                  />
                  <p className="text-xs text-muted-foreground">
                    Enter a direct URL to your trademark image (max 5MB)
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  <Input
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    required
                  />
                  <p className="text-xs text-muted-foreground">
                    Upload an image file (JPG, PNG, etc. - max 5MB)
                  </p>
                </div>
              )}

              {/* Image Preview */}
              {imagePreview && (
                <div className="mt-4">
                  <Label className="mb-2 block">Preview</Label>
                  <div className="border rounded-lg p-4 bg-gray-50">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={imagePreview}
                      alt="Trademark preview"
                      className="max-w-full h-auto max-h-64 mx-auto object-contain"
                      onError={() => {
                        setImagePreview(null);
                        setError("Failed to load image. Please check the URL or file.");
                      }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Supporting Documents */}
            <div className="space-y-4">
              <div>
                <Label htmlFor="documents">Supporting Documents (Optional)</Label>
                <p className="text-xs text-muted-foreground mb-2">
                  Upload additional documents (PNG, JPG, JPEG - max 10MB each)
                </p>
              </div>
              
              <div className="flex items-center gap-2">
                <Input
                  id="documents"
                  type="file"
                  accept=".png,.jpg,.jpeg"
                  onChange={handleDocumentUpload}
                  multiple
                  className="flex-1"
                />
              </div>

              {/* Document List */}
              {documents.length > 0 && (
                <div className="space-y-2">
                  <Label>Uploaded Documents ({documents.length})</Label>
                  <div className="border rounded-lg divide-y">
                    {documents.map((doc, index) => (
                      <div
                        key={index}
                        className="flex items-center justify-between p-3 hover:bg-gray-50"
                      >
                        <div className="flex items-center gap-2 flex-1 min-w-0">
                          <FileIcon className="h-4 w-4 text-blue-500 flex-shrink-0" />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate">{doc.name}</p>
                            <p className="text-xs text-muted-foreground">
                              {(doc.size / 1024).toFixed(2)} KB
                            </p>
                          </div>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeDocument(index)}
                          className="flex-shrink-0"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="flex gap-4 pt-4">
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
                {isSubmitting ? "Submitting..." : "Register Trademark"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
