"use client";

import React from "react";
import { useAuth } from "@/auth/useAuth";
import { RoutesUrls } from "@/utils/enum/routes-url";
import { usePathname, useRouter } from "next/navigation";
import { Skeleton } from "@/components/Skeleton";

const RECOVERY_ROUTES = [
  RoutesUrls.FORGOT_PASSWORD,
  RoutesUrls.RESET_PASSWORD,
];

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const isRecoveryRoute = RECOVERY_ROUTES.some((route) =>
    pathname.startsWith(route),
  );

  React.useEffect(() => {
    if (!loading && user && !isRecoveryRoute) {
      router.replace(
        user.role === "CLIENT"
          ? RoutesUrls.CLIENT_HOME
          : RoutesUrls.SPECIALIST_HOME,
      );
    }
  }, [user, loading, router, isRecoveryRoute]);

  if (loading || (user && !isRecoveryRoute)) {
    return (
      <section className="m-0 flex min-h-screen w-screen justify-center px-6 py-18 md:items-start md:py-20 lg:items-start">
        <div
          className="flex w-full flex-col gap-8 md:w-3/4 lg:w-[28rem]"
          aria-busy="true"
          aria-label="Carregando"
        >
          <Skeleton className="h-8 w-28 rounded-md" />
          <Skeleton className="h-7 w-52 rounded-md" />
          <Skeleton className="h-24 w-full rounded-lg" />
          <Skeleton className="h-24 w-full rounded-lg" />
        </div>
      </section>
    );
  }

  return <>{children}</>;
}
