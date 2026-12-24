import React from "react";
import { Skeleton } from "@/components/Skeleton";

export default function FooterSkeleton() {
  return (
    <div className="mt-10">
      <Skeleton className="h-32 w-full rounded-none" />
    </div>
  );
}
