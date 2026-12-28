"use client";

import React from "react";
import PrimaryButton from "@/components/Buttons/PrimaryButton";
import { clientCardClass } from "@/components/ClientPage";
import { RoutesUrls } from "@/utils/enum/routes-url";
import { useRouter } from "next/navigation";

export default function EmptyNextSessionCard() {
  const router = useRouter();
  const headingId = React.useId();

  return (
    <section
      aria-labelledby={headingId}
      className={`${clientCardClass} flex w-full flex-col items-center px-6 py-8 text-center shadow-md-gray-light md:px-8 md:py-10`}
    >
      <img
        src="/images/empty-schedule-illustration.svg"
        alt=""
        aria-hidden
        className="mb-4 h-28 w-28 object-contain md:h-32 md:w-32"
      />
      <h2
        id={headingId}
        className="text-base font-semibold text-gray-darkest md:text-lg"
      >
        Você não tem nenhuma sessão agendada
      </h2>
      <p className="mt-1 max-w-sm text-xs text-gray-500 md:text-sm">
        Quando houver atendimentos marcados, eles aparecem aqui.
      </p>
      <div className="mt-5 w-full max-w-[14rem]">
        <PrimaryButton
          text="Ver agenda"
          color="blue"
          size="md"
          fullWidth
          onClick={() => router.push(RoutesUrls.SPECIALIST_SCHEDULE)}
        />
      </div>
    </section>
  );
}