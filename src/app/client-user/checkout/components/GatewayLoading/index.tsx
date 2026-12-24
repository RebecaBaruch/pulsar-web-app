"use client";

import React from "react";
import CheckoutFlowLoadingScreen, {
  type CheckoutFlowLoadingVariant,
} from "../CheckoutFlowLoadingScreen";
import { readPendingBookingSnapshot } from "@/utils/bookingAttempt";

export type CheckoutGatewayPhase = "preparing" | "redirecting";

type CheckoutGatewayLoadingProps = {
  phase: CheckoutGatewayPhase;
};

const STATUS: Record<CheckoutGatewayPhase, string> = {
  preparing:
    "Estamos gerando o link seguro com a operadora. Isso costuma levar poucos segundos.",
  redirecting:
    "Você será redirecionado ao ambiente do Asaas em instantes.",
};

export default function CheckoutGatewayLoading({
  phase,
}: CheckoutGatewayLoadingProps) {
  const snapshot = readPendingBookingSnapshot();
  const variant: CheckoutFlowLoadingVariant =
    phase === "redirecting" ? "opening-gateway" : "preparing-link";

  return (
    <CheckoutFlowLoadingScreen
      variant={variant}
      statusLine={STATUS[phase]}
      specialistName={snapshot?.specialistName}
      specialistRole={snapshot?.specialistRole}
      specialistPhotoUrl={snapshot?.specialistPhotoUrl}
      appointmentDate={snapshot?.appointmentDate}
      appointmentTime={snapshot?.appointmentTime}
      timeZone={snapshot?.timeZone}
    />
  );
}