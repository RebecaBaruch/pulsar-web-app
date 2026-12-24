import React from "react";
import { Skeleton } from "@/components/Skeleton";

export default function LoggedNavBarSkeleton() {
  return (
    <div className="w-screen border-b border-gray-300 p-7">
      <nav className="mx-auto flex w-full max-w-[1440px] flex-row flex-wrap items-center justify-between px-10">
        <Skeleton className="h-8 w-28 rounded-md" />
        <Skeleton className="h-8 w-8 rounded-md lg:hidden" />
        <Skeleton className="hidden h-8 w-72 rounded-md lg:block" />
      </nav>
    </div>
  );
}
