export type EvaluationSpecialist = {
  notificationId?: string;
  specialistId: string;
  name: string;
  role: string;
  credentialCode: string;
  photoUrl?: string;
};

export const EVALUATION_COMMENT_MAX_LENGTH = 280;

export const EVALUATION_EMPTY_COMMENT_FALLBACK =
  "Avaliação sem comentário adicional.";

export type EvaluationFormValues = {
  rating: number;
  comment: string;
};
