import React from "react";
import { Skeleton } from "@/components/Skeleton";

export default function NotLoggedNavBarSkeleton() {
  return (
    <nav className="mb-6 w-full bg-white">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between px-6 py-4">
        <Skeleton className="h-8 w-24 rounded-md" />
        <Skeleton className="hidden h-8 w-80 rounded-md md:block" />
        <Skeleton className="h-8 w-8 rounded-md md:hidden" />
      </div>
    </nav>
  );
}
