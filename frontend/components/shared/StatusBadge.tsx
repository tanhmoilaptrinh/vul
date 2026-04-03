import { Badge } from "@/components/ui/badge";
import { TrademarkStatus, ReportStatus } from "@/lib/types";

interface StatusBadgeProps {
  status: TrademarkStatus | ReportStatus;
  type?: "trademark" | "report";
}

export default function StatusBadge({ status, type = "trademark" }: StatusBadgeProps) {
  const getStatusConfig = () => {
    if (type === "trademark") {
      switch (status as TrademarkStatus) {
        case "registered":
          return { color: "bg-green-100 text-green-800", label: "Registered" };
        case "pending":
          return { color: "bg-yellow-100 text-yellow-800", label: "Pending" };
        case "rejected":
          return { color: "bg-red-100 text-red-800", label: "Rejected" };
        case "expired":
          return { color: "bg-gray-100 text-gray-800", label: "Expired" };
        default:
          return { color: "bg-blue-100 text-blue-800", label: status };
      }
    } else {
      switch (status as ReportStatus) {
        case "open":
          return { color: "bg-blue-100 text-blue-800", label: "Open" };
        case "in_progress":
          return { color: "bg-yellow-100 text-yellow-800", label: "In Progress" };
        case "resolved":
          return { color: "bg-green-100 text-green-800", label: "Resolved" };
        case "rejected":
          return { color: "bg-red-100 text-red-800", label: "Rejected" };
        default:
          return { color: "bg-gray-100 text-gray-800", label: status };
      }
    }
  };

  const config = getStatusConfig();

  return (
    <Badge className={config.color} variant="secondary">
      {config.label}
    </Badge>
  );
}
