import React from "react";
import AppointmentResume, {
  AppointmentResumeProps,
} from "../AppointmentResume";
import BenefitCheck from "../BenefitCheck";
import {
  ClientPageHeader,
  ClientPageShell,
  clientCardClass,
} from "@/components/ClientPage";
import { Skeleton } from "@/components/Skeleton";

type CheckoutSkeletonProps = {
  appointmentDetails: AppointmentResumeProps;
};

function PaymentOptionsSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <Skeleton className="h-4 w-36" />
      <div className={`${clientCardClass} flex flex-col gap-4 p-4`}>
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="flex items-center gap-4">
            <Skeleton className="h-8 w-10 shrink-0 rounded-lg" />
            <Skeleton className="h-4 flex-1 max-w-24" />
            <Skeleton className="h-5 w-5 shrink-0 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

function CheckoutSummarySkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <Skeleton className="h-4 w-40" />
      <div
        className={`${clientCardClass} flex w-full max-w-xs flex-col gap-3 p-4`}
      >
        <div className="flex justify-between">
          <Skeleton className="h-3 w-14" />
          <Skeleton className="h-3 w-12" />
        </div>
        <div className="flex justify-between">
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-3 w-8" />
        </div>
        <hr className="my-1 border-dashed border-gray-light" />
        <div className="flex justify-between">
          <Skeleton className="h-4 w-10" />
          <Skeleton className="h-4 w-14" />
        </div>
      </div>
    </div>
  );
}

export default function CheckoutSkeleton({
  appointmentDetails,
}: CheckoutSkeletonProps) {
  return (
    <ClientPageShell>
      <div className="flex flex-col gap-8" aria-busy="true" aria-label="Carregando checkout">
        <ClientPageHeader
          title="Checkout"
          description="Confirme os detalhes do seu agendamento e escolha a forma de pagamento."
          align="center"
        />

        <div className="w-full flex flex-col md:flex-row gap-6 md:gap-12">
          <div className="w-full flex flex-col gap-6">
            <AppointmentResume {...appointmentDetails} />
            <PaymentOptionsSkeleton />
          </div>

          <div
            className={`flex w-full flex-col gap-4 md:p-6 ${clientCardClass}`}
          >
            <BenefitCheck />
            <CheckoutSummarySkeleton />
            <Skeleton className="h-11 w-full rounded-md" />
          </div>
        </div>
      </div>
    </ClientPageShell>
  );
}