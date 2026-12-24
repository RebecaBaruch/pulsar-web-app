"use client";

import { clientCardClass } from "@/components/ClientPage";
import Link from "next/link";
import React from "react";
import { RoutesUrls } from "@/utils/enum/routes-url";

export default function BenefitCheck() {
  return (
    <div className="flex flex-col gap-2">
      <h2 className="text-sm font-medium">Benefício corporativo</h2>
      <div className={`${clientCardClass} w-full min-w-0 p-3 text-gray-darkest`}>
        <p className="text-xs leading-snug text-gray-dark">
          <span className="block">
            Com benefício no{" "}
            <Link
              href={RoutesUrls.USER_PROFILE}
              className="font-medium text-blue hover:text-blue-dark"
            >
              seu perfil
            </Link>
            , desconto automático.
          </span>
          <span className="block">Valor exibido sem desconto.</span>
        </p>
      </div>
    </div>
  );
}