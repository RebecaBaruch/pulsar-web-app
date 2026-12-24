import React from "react";
import { Skeleton } from "@/components/Skeleton";

export const ScheduleSkeleton: React.FC = () => {
  return (
    <div
      className="flex h-[100vh] w-full flex-col gap-4 overflow-hidden overscroll-none md:gap-8"
      aria-busy="true"
      aria-label="Carregando agenda"
    >
      <div className="flex flex-1 flex-col gap-4 overflow-y-auto md:gap-6">
        <Skeleton className="hidden h-8 w-36 rounded-md lg:block" />

        <div className="hidden w-full grid-cols-3 gap-4 md:grid">
          <Skeleton className="h-24 w-full rounded-lg" />
          <Skeleton className="h-24 w-full rounded-lg" />
          <Skeleton className="h-24 w-full rounded-lg" />
        </div>

        <Skeleton className="h-[28rem] w-full rounded-lg md:h-[32rem]" />
      </div>
    </div>
  );
};
