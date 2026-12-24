import React from "react";
import { ClientPageShell } from "@/components/ClientPage";
import { Skeleton } from "@/components/Skeleton";

export default function CheckoutSkeleton() {
  return (
    <ClientPageShell>
      <div
        className="flex flex-col gap-8"
        aria-busy="true"
        aria-label="Carregando checkout"
      >
        <div className="flex flex-col gap-2 md:items-center">
          <Skeleton className="h-8 w-40 rounded-md" />
          <Skeleton className="h-4 w-72 max-w-full rounded-md" />
        </div>

        <div className="flex w-full flex-col gap-6 md:flex-row md:gap-12">
          <div className="flex w-full flex-col gap-6">
            <Skeleton className="h-36 w-full rounded-lg" />
            <Skeleton className="h-44 w-full rounded-lg" />
          </div>

          <div className="flex w-full min-w-0 flex-col gap-4">
            <Skeleton className="h-24 w-full rounded-lg" />
            <Skeleton className="h-32 w-full rounded-lg" />
            <Skeleton className="h-11 w-full rounded-md" />
          </div>
        </div>
      </div>
    </ClientPageShell>
  );
}
