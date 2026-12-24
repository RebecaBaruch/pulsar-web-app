"use client";

import { useEffect } from "react";
import LoggedNavBar from "@/components/NavBar/LoggedNavBar";
import { useRouter } from "next/navigation";
import { RoutesUrls } from "@/utils/enum/routes-url";
import { useAuth } from "@/auth/useAuth";
import Footer from "@/components/Footer";
import LoggedNavBarSkeleton from "@/components/NavBar/LoggedNavBar/LoggedNavBarSkeleton";
import { Skeleton } from "@/components/Skeleton";

export default function ClientLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && (!user || user.role !== "CLIENT")) {
      router.replace(RoutesUrls.USER_TYPE);
    }
  }, [user, loading, router]);

  if (loading) {
    return (
      <div className="flex min-h-dvh w-full flex-1 flex-col">
        <LoggedNavBarSkeleton />
        <div className="container mx-auto flex w-full max-w-[1280px] flex-col gap-6 p-4 lg:p-8">
          <Skeleton className="h-8 w-48 rounded-md" />
          <Skeleton className="h-32 w-full rounded-lg" />
          <Skeleton className="h-24 w-full rounded-lg" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh w-full flex-1 flex-col">
      <LoggedNavBar />
      <div className="container mx-auto w-full max-w-[1280px] p-4 lg:p-8">
        {children}
      </div>
      <Footer className="mt-auto shrink-0" />
    </div>
  );
}
