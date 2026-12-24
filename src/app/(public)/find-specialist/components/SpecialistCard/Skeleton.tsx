"use client";

import { Skeleton } from "@/components/Skeleton";
import React from "react";

export default function SpecialistCardSkeleton() {
  return (
    <div
      className="flex h-full w-full flex-col gap-4 rounded-2xl bg-white p-4 shadow-md"
      aria-hidden
    >
      <div className="flex items-start gap-3">
        <Skeleton className="h-14 w-14 shrink-0 rounded-md" />
        <div className="flex min-w-0 flex-1 flex-col gap-2 pt-1">
          <Skeleton className="h-4 w-3/4 rounded-md" />
          <Skeleton className="h-3 w-1/2 rounded-md" />
        </div>
      </div>
      <Skeleton className="h-16 w-full rounded-md" />
    </div>
  );
}
