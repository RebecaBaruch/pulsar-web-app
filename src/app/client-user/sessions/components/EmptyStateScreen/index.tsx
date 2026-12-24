"use client";

import Tapume from "@/components/Tapume";
import { RoutesUrls } from "@/utils/enum/routes-url";
import React from "react";
import { ActiveTab } from "../SessionsHeader";

type EmptyStateScreenProps = {
  type: ActiveTab;
};

export default function EmptyStateScreen({ type }: EmptyStateScreenProps) {
  const title =
    type === "next" ? "Nenhuma sessão agendada" : "Nenhuma sessão realizada";
  const description =
    type === "next"
      ? "Você ainda não tem sessões agendadas. Escolha um especialista e agende sua sessão!"
      : "Você ainda não realizou nenhuma sessão. Agende uma sessão para começar!";
  const imageSrc =
    type === "next"
      ? "/images/empty-schedule-illustration.svg"
      : "/images/empty-history-illustration.svg";

  return (
    <Tapume
      variant="empty"
      title={title}
      description={description}
      illustrationSrc={imageSrc}
      action={{
        label: "Agendar sessão",
        href: RoutesUrls.FIND_SPECIALIST,
      }}
    />
  );
}
