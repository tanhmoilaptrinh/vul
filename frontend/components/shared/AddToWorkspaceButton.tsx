"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { usersApi } from "@/lib/api/users";
import { Briefcase, Check } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useRouter } from "next/navigation";

interface AddToWorkspaceButtonProps {
  trademarkId: number;
}

export default function AddToWorkspaceButton({ trademarkId }: AddToWorkspaceButtonProps) {
  const { user } = useAuth();
  const router = useRouter();
  const [inWorkspace, setInWorkspace] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (user) {
      checkWorkspaceStatus();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, trademarkId]);

  const checkWorkspaceStatus = async () => {
    try {
      const status = await usersApi.checkInWorkspace(trademarkId);
      setInWorkspace(status);
    } catch (error) {
      console.error("Failed to check workspace status:", error);
    }
  };

  const handleToggleWorkspace = async () => {
    if (!user) {
      router.push("/auth/login");
      return;
    }

    try {
      setIsLoading(true);
      if (inWorkspace) {
        await usersApi.removeFromWorkspace(trademarkId);
        setInWorkspace(false);
      } else {
        await usersApi.addToWorkspace(trademarkId);
        setInWorkspace(true);
      }
    } catch (error) {
      console.error("Failed to update workspace:", error);
      alert("Failed to update workspace. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  if (!user) {
    return (
      <Button onClick={() => router.push("/auth/login")} variant="outline">
        <Briefcase className="h-4 w-4 mr-2" />
        Login to Add to Workspace
      </Button>
    );
  }

  return (
    <Button
      onClick={handleToggleWorkspace}
      disabled={isLoading}
      variant={inWorkspace ? "default" : "outline"}
    >
      {inWorkspace ? (
        <>
          <Check className="h-4 w-4 mr-2" />
          In Workspace
        </>
      ) : (
        <>
          <Briefcase className="h-4 w-4 mr-2" />
          Add to Workspace
        </>
      )}
    </Button>
  );
}
