"use client";

import { clientCardClass } from "@/components/ClientPage";
import Link from "next/link";
import React from "react";
import { RoutesUrls } from "@/utils/enum/routes-url";

export default function BenefitCheck() {
  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-sm font-medium">Benefício corporativo</h2>
      <div className={`${clientCardClass} flex flex-col gap-2 p-4 text-gray-darkest`}>
        <p className="text-sm leading-relaxed text-gray">
          Se você ativou um benefício no{" "}
          <Link
            href={RoutesUrls.USER_PROFILE}
            className="font-medium text-blue hover:text-blue-dark"
          >
            seu perfil
          </Link>
          , o desconto será aplicado automaticamente neste pagamento.
        </p>
        <p className="text-xs text-gray-dark">
          O valor exibido é o preço da sessão antes do benefício.
        </p>
      </div>
    </div>
  );
}