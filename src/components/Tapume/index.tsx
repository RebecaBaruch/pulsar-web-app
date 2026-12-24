"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { faTriangleExclamation } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import PrimaryButton from "@/components/Buttons/PrimaryButton";
import Footer from "@/components/Footer";
import NavBar from "@/components/NavBar";

export type TapumeVariant = "empty" | "error" | "notFound";
export type TapumeSize = "page" | "section" | "compact";

export type TapumeAction = {
  label: string;
  onClick?: () => void;
  href?: string;
};

export type TapumeProps = {
  variant: TapumeVariant;
  title: string;
  description: string;
  action?: TapumeAction;
  illustrationSrc?: string;
  illustrationAlt?: string;
  size?: TapumeSize;
  className?: string;
};

export const TAPUME_ERROR_DESCRIPTION =
  "O acesso deve voltar ao normal em breve. Tente novamente em instantes.";

const variantSurface: Record<TapumeVariant, string> = {
  empty: "bg-blue-lightest",
  notFound: "bg-blue-lightest",
  error: "border border-amber-200 bg-amber-50",
};

const sizeShell: Record<TapumeSize, string> = {
  page: "gap-4 p-6 md:p-10",
  section: "gap-2 p-4",
  compact: "gap-2 p-4",
};

const sizeImage: Record<TapumeSize, string> = {
  page: "h-32 w-32 md:h-40 md:w-40",
  section: "h-24 w-24 md:h-32 md:w-32",
  compact: "h-16 w-16",
};

const sizeTitle: Record<TapumeSize, string> = {
  page: "text-xl font-semibold text-gray-darkest md:text-2xl",
  section: "font-semibold text-gray-darkest md:text-lg",
  compact: "text-sm font-semibold text-gray-darkest",
};

const sizeDescription: Record<TapumeSize, string> = {
  page: "mt-1 text-sm text-gray-dark md:text-base",
  section: "mt-1 text-xs text-gray-dark md:text-sm",
  compact: "mt-0.5 text-xs text-gray-dark",
};

const defaultIllustration: Record<TapumeVariant, string | null> = {
  empty: "/images/empty-schedule-illustration.svg",
  notFound: "/images/empty-history-illustration.svg",
  error: null,
};

export default function Tapume({
  variant,
  title,
  description,
  action,
  illustrationSrc,
  illustrationAlt = "",
  size = "section",
  className = "",
}: TapumeProps) {
  const router = useRouter();
  const imageSrc =
    illustrationSrc ?? defaultIllustration[variant] ?? undefined;
  const showImage = Boolean(imageSrc) && size !== "compact";

  const handleAction = () => {
    if (action?.onClick) {
      action.onClick();
      return;
    }
    if (action?.href) {
      router.push(action.href);
    }
  };

  return (
    <div
      className={`flex w-full flex-col items-center justify-center rounded-lg ${variantSurface[variant]} ${sizeShell[size]} ${className}`.trim()}
      role={variant === "error" ? "alert" : "status"}
    >
      {variant === "error" ? (
        <div
          className="flex h-16 w-16 items-center justify-center rounded-full bg-amber-100 md:h-20 md:w-20"
          aria-hidden
        >
          <FontAwesomeIcon
            icon={faTriangleExclamation}
            className="text-2xl text-amber-600 md:text-3xl"
          />
        </div>
      ) : showImage ? (
        <img
          src={imageSrc}
          alt={illustrationAlt}
          className={`${sizeImage[size]} object-contain`}
        />
      ) : null}

      <div className="flex w-full max-w-lg flex-col items-center justify-center gap-4 text-center">
        <div className="w-full">
          <h2 className={sizeTitle[size]}>{title}</h2>
          <p className={sizeDescription[size]}>{description}</p>
        </div>
        {action ? (
          <div className="w-fit">
            <PrimaryButton
              text={action.label}
              fullWidth={false}
              onClick={handleAction}
            />
          </div>
        ) : null}
      </div>
    </div>
  );
}

type TapumePageProps = {
  children: React.ReactNode;
  withChrome?: boolean;
};

export function TapumePage({
  children,
  withChrome = true,
}: TapumePageProps) {
  const body = (
    <div className="flex w-full flex-1 items-center justify-center px-4 py-16">
      <div className="w-full max-w-[560px]">{children}</div>
    </div>
  );

  if (!withChrome) {
    return body;
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <NavBar />
      {body}
      <Footer />
    </div>
  );
}
