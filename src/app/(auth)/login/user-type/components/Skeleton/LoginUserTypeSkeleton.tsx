"use client";

import React from "react";
import { Skeleton } from "@/components/Skeleton";

export default function LoginUserTypeSkeleton() {
  return (
    <div
      className="flex w-full flex-col gap-8 md:w-3/4 lg:w-[28rem]"
      aria-busy="true"
      aria-label="Carregando"
    >
      <Skeleton className="h-8 w-28 rounded-md" />
      <Skeleton className="h-7 w-52 rounded-md" />
      <div className="flex w-full flex-col gap-4">
        <Skeleton className="h-24 w-full rounded-lg" />
        <Skeleton className="h-24 w-full rounded-lg" />
      </div>
    </div>
  );
}
