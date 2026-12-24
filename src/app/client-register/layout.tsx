"use client";

import React from "react";
import { useAuth } from "@/auth/useAuth";
import { RoutesUrls } from "@/utils/enum/routes-url";
import { useRouter } from "next/navigation";
import { Skeleton } from "@/components/Skeleton";

export default function RegisterLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, loading } = useAuth();
  const router = useRouter();

  React.useEffect(() => {
    if (!loading && user) {
      // Redirect logged-in users to their appropriate home page
      router.replace(
        user.role === "CLIENT"
          ? RoutesUrls.CLIENT_HOME
          : RoutesUrls.SPECIALIST_HOME
      );
    }
  }, [user, loading, router]);

  // Don't render register page if user is already logged in
  if (loading || user) {
    return (
      <div
        className="mx-auto flex w-full max-w-xl flex-col gap-6 px-6 py-16"
        aria-busy="true"
        aria-label="Carregando"
      >
        <Skeleton className="h-8 w-40 rounded-md" />
        <Skeleton className="h-12 w-full rounded-md" />
        <Skeleton className="h-12 w-full rounded-md" />
        <Skeleton className="h-12 w-full rounded-md" />
      </div>
    );
  }

  return <>{children}</>;
}
