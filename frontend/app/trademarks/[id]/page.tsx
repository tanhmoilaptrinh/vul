"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import Image from "next/image";
import { Trademark } from "@/lib/types";
import { getImageUrl } from "@/lib/api-client";
import { trademarksApi } from "@/lib/api/trademarks";
import AddToWorkspaceButton from "@/components/shared/AddToWorkspaceButton";
import DocumentViewer from "@/components/shared/DocumentViewer";
import LoadingSpinner from "@/components/shared/LoadingSpinner";

const statusColors = {
  pending: "bg-yellow-500",
  registered: "bg-green-500",
  rejected: "bg-red-500",
  expired: "bg-gray-500",
};

export default function TrademarkDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [trademark, setTrademark] = useState<Trademark | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const idParam = params?.id as string | undefined;
  const id = idParam ? parseInt(idParam, 10) : NaN;

  useEffect(() => {
    if (isNaN(id)) {
      setError("Invalid trademark ID");
      setIsLoading(false);
      return;
    }

    const fetchTrademark = async () => {
      try {
        setIsLoading(true);
        const data = await trademarksApi.getById(id);
        setTrademark(data);
        setError(null);
      } catch (err) {
        console.error("Failed to fetch trademark:", err);
        setError("Trademark not found");
      } finally {
        setIsLoading(false);
      }
    };

    fetchTrademark();
  }, [id]);

  if (isLoading) {
    return <LoadingSpinner text="Loading trademark details..." />;
  }

  if (error || !trademark) {
    return (
      <div className="container mx-auto py-8 px-4 max-w-4xl">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Trademark Not Found</h1>
          <p className="text-muted-foreground mb-4">{error || "The trademark you're looking for doesn't exist."}</p>
          <Button onClick={() => router.push("/search")} variant="outline">
            ← Back to Search
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4 max-w-4xl">
      <div className="mb-6">
        <Button 
          variant="outline" 
          className="mb-4"
          onClick={() => router.push("/search")}
        >
          ← Back to Search
        </Button>
        <h1 className="text-3xl font-bold mb-2">Trademark Details</h1>
        <p className="text-muted-foreground">
          View detailed information about this trademark
        </p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <CardTitle className="text-2xl mb-2">{trademark.mark_name}</CardTitle>
              <CardDescription>
                {trademark.order_number && (
                  <span className="block mb-1">Order: {trademark.order_number}</span>
                )}
                <span className="block">Class: {trademark.class_number}</span>
              </CardDescription>
            </div>
            <div className="flex flex-col gap-2 items-end">
              <Badge className={statusColors[trademark.status as keyof typeof statusColors] || "bg-blue-500"}>
                {trademark.status.toUpperCase()}
              </Badge>
              <AddToWorkspaceButton trademarkId={trademark.id} />
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Trademark Image */}
          {trademark.image_url && (
            <div className="flex justify-center">
              <div className="relative w-full max-w-md h-64 border rounded-lg overflow-hidden bg-gray-50">
                <Image
                  src={getImageUrl(trademark.image_url) || ""}
                  alt={trademark.mark_name}
                  fill
                  className="object-contain p-4"
                  unoptimized
                />
              </div>
            </div>
          )}

          <Separator />

          {/* Owner Information */}
          <div>
            <h3 className="text-lg font-semibold mb-3">Owner Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-muted-foreground">Owner Name</p>
                <p className="font-medium">{trademark.owner_name}</p>
              </div>
              {trademark.owner_contact && (
                <div>
                  <p className="text-sm text-muted-foreground">Contact</p>
                  <p className="font-medium">{trademark.owner_contact}</p>
                </div>
              )}
              {trademark.owner_phone && (
                <div>
                  <p className="text-sm text-muted-foreground">Phone</p>
                  <p className="font-medium">{trademark.owner_phone}</p>
                </div>
              )}
            </div>
          </div>

          <Separator />

          {/* Application Information */}
          <div>
            <h3 className="text-lg font-semibold mb-3">Application Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {trademark.application_date && (
                <div>
                  <p className="text-sm text-muted-foreground">Application Date</p>
                  <p className="font-medium">
                    {new Date(trademark.application_date).toLocaleDateString()}
                  </p>
                </div>
              )}
              {trademark.registration_date && (
                <div>
                  <p className="text-sm text-muted-foreground">Registration Date</p>
                  <p className="font-medium">
                    {new Date(trademark.registration_date).toLocaleDateString()}
                  </p>
                </div>
              )}
              <div>
                <p className="text-sm text-muted-foreground">Status</p>
                <p className="font-medium capitalize">{trademark.status}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Class Number</p>
                <p className="font-medium">{trademark.class_number}</p>
              </div>
            </div>
          </div>

          {/* Description */}
          {trademark.description && (
            <>
              <Separator />
              <div>
                <h3 className="text-lg font-semibold mb-3">Description</h3>
                <p className="text-muted-foreground leading-relaxed">
                  {trademark.description}
                </p>
              </div>
            </>
          )}

          <Separator />

          {/* Metadata */}
          <div>
            <h3 className="text-lg font-semibold mb-3">Record Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-muted-foreground">Created At</p>
                <p className="font-medium">
                  {new Date(trademark.created_at).toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Last Updated</p>
                <p className="font-medium">
                  {new Date(trademark.updated_at).toLocaleString()}
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Document Viewer Section */}
      <div className="mt-6">
        <DocumentViewer trademarkId={trademark.id} />
      </div>
    </div>
  );
}
