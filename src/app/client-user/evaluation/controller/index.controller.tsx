"use client";

import React, { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { RoutesUrls } from "@/utils/enum/routes-url";
import { notifySessionReviewSubmitted } from "@/components/ClientNotificationBell/events";
import {
  markClientNotificationRead,
  submitSpecialistReview,
  ClientUserApiError,
} from "@/app/client-user/services/clientUserApi";
import EvaluationView from "../view/index.view";
import {
  EVALUATION_EMPTY_COMMENT_FALLBACK,
  EvaluationFormValues,
} from "../types";
import { specialistFromSearchParams } from "../utils/query";

function reviewSubmitErrorMessage(error: unknown): string {
  if (error instanceof ClientUserApiError) {
    if (error.status === 409) {
      return "Você só pode avaliar após concluir uma sessão com este especialista, ou já possui uma avaliação publicada.";
    }
    if (error.status === 503) {
      return "O serviço de moderação está indisponível. Tente novamente em alguns minutos.";
    }
    if (error.status === 400) {
      return (
        error.message ||
        "Revise sua avaliação. Comentários não podem estar vazios nem conter dados pessoais."
      );
    }
    return error.message || "Não foi possível enviar a avaliação.";
  }
  return "Não foi possível enviar a avaliação.";
}

function EvaluationControllerInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [submitting, setSubmitting] = React.useState(false);

  const specialist = React.useMemo(
    () => specialistFromSearchParams(searchParams),
    [searchParams],
  );

  const handleCancel = () => {
    if (window.history.length > 1) {
      router.back();
      return;
    }
    router.push(RoutesUrls.CLIENT_HOME);
  };

  const handleGoHome = () => {
    router.push(RoutesUrls.CLIENT_HOME);
  };

  const handleSubmit = async (values: EvaluationFormValues) => {
    if (!specialist || values.rating < 1 || submitting) return;

    setSubmitting(true);
    try {
      const comment = values.comment.trim() || EVALUATION_EMPTY_COMMENT_FALLBACK;
      const response = await submitSpecialistReview({
        specialistId: specialist.specialistId,
        rating: values.rating,
        comment,
      });

      if (specialist.notificationId) {
        try {
          await markClientNotificationRead(specialist.notificationId);
        } catch {
          // A avaliação já foi salva; falha ao marcar notificação não bloqueia o fluxo.
        }
        notifySessionReviewSubmitted(specialist.notificationId);
      }

      if (response.status === "REJECTED") {
        toast.error(
          "Sua avaliação não foi publicada. Revise o texto e tente novamente.",
        );
        return;
      }

      toast.success("Avaliação enviada");
      router.push(RoutesUrls.CLIENT_SESSIONS);
    } catch (error) {
      toast.error(reviewSubmitErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <EvaluationView
      specialist={specialist}
      submitting={submitting}
      onSubmit={(values) => void handleSubmit(values)}
      onCancel={handleCancel}
      onGoHome={handleGoHome}
    />
  );
}

export default function EvaluationController() {
  return (
    <Suspense fallback={null}>
      <EvaluationControllerInner />
    </Suspense>
  );
}