import Link from "next/link";
import Image from "next/image";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Trademark } from "@/lib/types";
import { getImageUrl } from "@/lib/api-client";
import { Calendar, Building2, Tag } from "lucide-react";

interface TrademarkCardProps {
  trademark: Trademark;
}

export default function TrademarkCard({ trademark }: TrademarkCardProps) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case "registered":
        return "bg-green-100 text-green-800";
      case "pending":
        return "bg-yellow-100 text-yellow-800";
      case "rejected":
        return "bg-red-100 text-red-800";
      case "expired":
        return "bg-gray-100 text-gray-800";
      default:
        return "bg-blue-100 text-blue-800";
    }
  };

  return (
    <Card className="hover:shadow-lg transition-shadow">
      <CardHeader className="pb-3">
        {/* Trademark Image */}
        <div className="relative w-full h-40 rounded-md mb-4 flex items-center justify-center overflow-hidden">
          {trademark.image_url ? (
            <Image
              src={getImageUrl(trademark.image_url) || ""}
              alt={trademark.mark_name}
              fill
              className="object-contain p-2"
              unoptimized
            />
          ) : (
            <div className="text-gray-400 text-center">
              <Tag className="h-12 w-12 mx-auto mb-2" />
              <p className="text-sm">No image</p>
            </div>
          )}
        </div>

        {/* Status Badge */}
        <Badge className={getStatusColor(trademark.status)} variant="secondary">
          {trademark.status.toUpperCase()}
        </Badge>
      </CardHeader>

      <CardContent className="space-y-2">
        {/* Mark Name */}
        <h3 className="font-bold text-lg truncate">{trademark.mark_name}</h3>

        {/* Owner */}
        <div className="flex items-center text-sm text-muted-foreground">
          <Building2 className="h-4 w-4 mr-2" />
          <span className="truncate">{trademark.owner_name}</span>
        </div>

        {/* Class Number */}
        <div className="flex items-center text-sm text-muted-foreground">
          <Tag className="h-4 w-4 mr-2" />
          <span>Class: {trademark.class_number}</span>
        </div>

        {/* Registration Date */}
        {trademark.registration_date && (
          <div className="flex items-center text-sm text-muted-foreground">
            <Calendar className="h-4 w-4 mr-2" />
            <span>Registered: {new Date(trademark.registration_date).toLocaleDateString()}</span>
          </div>
        )}

        {/* Order Number */}
        {trademark.order_number && (
          <p className="text-xs text-muted-foreground">
            Order: {trademark.order_number}
          </p>
        )}
      </CardContent>

      <CardFooter>
        <Button asChild variant="outline" className="w-full">
          <Link href={`/trademarks/${trademark.id}`}>View Details</Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
