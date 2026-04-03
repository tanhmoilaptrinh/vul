"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import TrademarkCard from "@/components/shared/TrademarkCard";
import LoadingSpinner from "@/components/shared/LoadingSpinner";
import { trademarksApi } from "@/lib/api/trademarks";
import { Trademark, TrademarkStatus } from "@/lib/types";
import { Search, Filter } from "lucide-react";

function SearchContent() {
  const searchParams = useSearchParams();
  const [trademarks, setTrademarks] = useState<Trademark[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState(searchParams.get("query") || "");
  const [statusFilter, setStatusFilter] = useState<TrademarkStatus | "all">("all");
  const [classFilter, setClassFilter] = useState("");

  useEffect(() => {
    loadTrademarks();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadTrademarks = async () => {
    try {
      setIsLoading(true);
      const params: Record<string, string> = {};
      
      if (searchQuery) params.query = searchQuery;
      if (statusFilter && statusFilter !== "all") params.status = statusFilter;
      if (classFilter) params.class_number = classFilter;

      const response = await trademarksApi.search(params);
      setTrademarks(response.data);
    } catch (error) {
      console.error("Failed to load trademarks:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearch = () => {
    loadTrademarks();
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Search Trademarks</h1>
        <p className="text-muted-foreground">
          Find and explore registered trademarks
        </p>
      </div>

      {/* Search and Filters */}
      <div className="bg-white rounded-lg border p-6 mb-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="md:col-span-2">
            <Input
              type="text"
              placeholder="Search by trademark name or owner..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            />
          </div>

          <Select value={statusFilter} onValueChange={(value: TrademarkStatus | "all") => setStatusFilter(value)}>
            <SelectTrigger>
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="registered">Registered</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
              <SelectItem value="expired">Expired</SelectItem>
            </SelectContent>
          </Select>

          <Input
            type="text"
            placeholder="Class number"
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
          />
        </div>

        <div className="mt-4">
          <Button onClick={handleSearch} className="w-full md:w-auto">
            <Search className="h-4 w-4 mr-2" />
            Search
          </Button>
        </div>
      </div>

      {/* Results */}
      {isLoading ? (
        <LoadingSpinner text="Searching trademarks..." />
      ) : (
        <>
          <div className="mb-4">
            <p className="text-sm text-muted-foreground">
              Found {trademarks.length} trademark{trademarks.length !== 1 ? "s" : ""}
            </p>
          </div>

          {trademarks.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {trademarks.map((trademark) => (
                <TrademarkCard key={trademark.id} trademark={trademark} />
              ))}
            </div>
          ) : (
            <div className="text-center py-16">
              <Filter className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No trademarks found</h3>
              <p className="text-muted-foreground">
                Try adjusting your search criteria
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<LoadingSpinner text="Loading search..." />}>
      <SearchContent />
    </Suspense>
  );
}
