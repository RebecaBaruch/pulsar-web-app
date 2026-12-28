"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import SpecialistSidebar from "@/components/NavBar/SpecialistSidebar";
import SpecialistHeader from "@/components/SpecialistHeader";
import NotificationBell from "@/components/NotificationBell";
import { useAuth } from "@/auth/useAuth";
import { RoutesUrls } from "@/utils/enum/routes-url";
import { Skeleton } from "@/components/Skeleton";
import { specialistMainShellClass } from "@/lib/specialistLayout";

export default function SpecialistLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && (!user || user.role !== "SPECIALIST")) {
      router.replace(RoutesUrls.USER_TYPE);
    }
  }, [user, loading, router]);

  if (loading) {
    return (
      <div className="flex h-screen flex-col overflow-hidden bg-gray-50 lg:flex-row">
        <Skeleton className="h-16 w-full rounded-none lg:h-screen lg:w-52" />
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <Skeleton className="h-16 w-full rounded-none" />
          <main className="flex flex-1 flex-col gap-6 bg-white p-4 lg:p-8">
            <Skeleton className="h-8 w-48 rounded-md" />
            <Skeleton className="h-40 w-full rounded-lg" />
            <Skeleton className="h-64 w-full rounded-lg" />
          </main>
        </div>
      </div>
    );
  }

  if (!user || user.role !== "SPECIALIST") {
    return null;
  }
  return (
    <div className="flex h-screen flex-col overflow-hidden bg-gray-50 lg:flex-row">
      <div className="flex w-full shrink-0 flex-row items-center justify-between bg-white shadow-sm lg:h-screen lg:w-52 lg:flex-col lg:justify-start lg:shadow-none">
        <SpecialistSidebar />
        <div className="flex shrink-0 items-center px-2 lg:hidden">
          <NotificationBell />
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col min-w-0 lg:min-h-screen">
        <SpecialistHeader />
        <main className="flex-1 overflow-auto bg-white p-4 lg:p-8">
          <div className={specialistMainShellClass}>{children}</div>
        </main>
      </div>
    </div>
  );
}
