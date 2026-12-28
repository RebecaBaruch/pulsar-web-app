export type SessionStatus =
  | "SCHEDULING"
  | "AWAITING_PAYMENT"
  | "CONFIRMED"
  | "PENDING_COMPLETION"
  | "CANCELLED"
  | "COMPLETED"
  | "NO_SHOW";

export type SpecialistType =
  | "PSICOLOGO"
  | "PSIQUIATRA"
  | "TERAPEUTA"
  | "EDUCADOR_FISICO"
  | "NUTRICIONISTA"
  | "ASSESSOR_FINANCEIRO";

export type BackendSession = {
  sessionId: string;
  specialistId: string;
  clientId: string;
  startTime: string;
  endTime: string;
  status?: SessionStatus;
  specialistName?: string;
  registrationNumber?: string;
  specialistType?: SpecialistType;
  /** Quando o cliente já enviou avaliação desta sessão. */
  reviewSubmitted?: boolean;
};

/** `GET /api/clients/me/sessions` — `ClientSessionResponse`. */
export type BackendClientSession = {
  sessionId: string;
  startsAt: string;
  endsAt: string;
  status?: SessionStatus;
  specialistId: string;
  specialistName?: string;
  registrationNumber?: string;
  specialistType?: SpecialistType;
};

/** `GET /api/clients/me/sessions` — `ClientSessionsResponse`. */
export type BackendClientSessionsResponse = {
  futureSessions?: BackendClientSession[];
  history?: BackendClientSession[];
};

export type BackendSpecialistDetails = {
  id: string;
  name: string;
  telephone?: string;
  phone?: string;
  registrationNumber?: string;
  city?: string;
  state?: string;
  specialistType?: SpecialistType;
  price?: number;
  sessionsCompleted?: number;
  presentation?: {
    about?: string;
    personalDescription?: string;
    presentationVideoUrl?: string;
    base64Image?: string;
    academicHistory?: string[];
    specializations?: string[];
    therapeuticApproaches?: string[];
  };
};

export type BackendAddressResponse = {
  street?: string;
  city?: string;
  state?: string;
  zipcode?: string;
  neighbourhood?: string;
};

export type BackendEmergencyContact = {
  name?: string;
  phoneNumber?: string;
  relationshipDegree?: string;
};

/**
 * Contrato de leitura `GET /api/users/me` (Java).
 * O CPF não vem nesse endpoint; o BFF complementa via `GET /api/users/{userId}`.
 */
export type BackendClientProfile = {
  name?: string;
  email?: string;
  telephone?: string;
  cpf?: string;
  birthday?: string;
  emergencyContact?: BackendEmergencyContact;
  addressResponse?: BackendAddressResponse;
};

/** Endereço em `PATCH /api/users/me` (`Address` no Java). */
export type BackendAddressPatch = {
  street?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  neighbourhood?: string;
};

/** Contrato de escrita `PATCH /api/users/me` (`UpdateUserProfileRequest`). */
export type BackendUpdateUserProfileRequest = {
  name?: string;
  email?: string;
  phone?: string;
  address?: BackendAddressPatch;
  emergencyContact?: BackendEmergencyContact;
  about?: string;
  personalDescription?: string;
  presentationVideoUrl?: string;
  base64Image?: string;
  education?: string[];
  clinicalSpecialties?: string[];
  therapeuticApproaches?: string[];
  specialistType?: SpecialistType;
  sessionPrice?: number;
  dateOfBirth?: string;
};

export type BackendClientProfilePatch = BackendUpdateUserProfileRequest;

export type PaymentMethodBackend =
  | "CREDIT_CARD"
  | "BOLETO"
  | "PIX"
  | "DEBIT_CARD";

/** `POST /api/payments` — o desconto de parceiro é calculado no backend. */
export type CreatePaymentRequest = {
  sessionId: string;
  specialistId: string;
  paymentMethod: PaymentMethodBackend;
};

export type RedeemPartnerCodeRequest = {
  code: string;
};

/** `POST /api/payments` quando o backend ainda não devolve a URL do gateway. */
export type CreatePaymentResponse = {
  paymentId: string;
  paymentUrl?: string;
};

export type PaymentProcessedResponse = {
  paymentId: string;
  paymentUrl: string;
};

export type ScheduleSessionRequest = {
  clientId: string;
  specialistId: string;
  startTime: string;
  endTime: string;
};

export type ScheduleSessionResponse = {
  sessionId: string;
  specialistId: string;
  clientId: string;
  startTime: string;
  endTime: string;
};

export type BookingAttemptStatus =
  | "PENDING_PAYMENT"
  | "CONSUMED"
  | "EXPIRED"
  | "CANCELLED";

export type BookingAttemptPaymentStatus =
  | "CREATED"
  | "PENDING"
  | "PAID"
  | string;

/** `POST /api/booking-attempts` */
export type CreateBookingAttemptRequest = {
  specialistId: string;
  startAt: string;
  endAt: string;
  paymentMethod: PaymentMethodBackend;
  /** Repassado ao backend para `callback.successUrl` no Asaas (quando suportado). */
  paymentSuccessRedirectUrl?: string;
};

export type BookingAttemptResponse = {
  bookingAttemptId: string;
  paymentId: string;
  sessionId: string | null;
  status: BookingAttemptStatus;
  paymentStatus: BookingAttemptPaymentStatus;
  paymentUrl: string | null;
  expiresAt: string;
};

/** `POST /api/auth/register` — cadastro de cliente (Java). */
export type BackendRegistrationAddress = {
  street: string;
  city: string;
  state: string;
  zipCode: string;
  neighbourhood: string;
};

export type BackendRegistrationEmergencyContact = {
  name: string;
  phoneNumber: string;
  relationshipDegree?: string;
};

export type BackendClientRegistrationRequest = {
  name: string;
  cpf: string;
  telephone: string;
  email: string;
  password: string;
  role: "CLIENT";
  dateOfBirth: string;
  address: BackendRegistrationAddress;
  emergencyContact: BackendRegistrationEmergencyContact;
};

export type BackendClientRegistrationResponse = {
  userId: string;
};

/** `POST /api/auth/reset-password/request` — dispara o e-mail de recuperação. */
export type BackendResetPasswordEmailRequest = {
  email: string;
};

/** `POST /api/auth/reset-password/confirm` — define a nova senha com o token do e-mail. */
export type BackendResetPasswordRequest = {
  token: string;
  newPassword: string;
};

export type BackendNotificationType =
  | "SESSION_SCHEDULED"
  | "SESSION_RESCHEDULED"
  | "SESSION_CANCELLED_BY_SPECIALIST"
  | "SESSION_CANCELLED_BY_CLIENT"
  | "SESSION_COMPLETION_REQUESTED"
  | "SESSION_REVIEW_REQUESTED";

/** Item de `GET /api/notifications`. */
export type BackendNotification = {
  id: string;
  type: BackendNotificationType;
  title: string;
  message: string;
  sessionId: string;
  specialistId: string;
  read: boolean;
  createdAt: string;
  readAt?: string | null;
};

/** Página Spring (`Page<NotificationResponse>`). */
export type BackendNotificationsPage = {
  content: BackendNotification[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
};

export type BackendUnreadNotificationCount = {
  unreadCount: number;
};

export type ReviewStatus = "PENDING" | "PUBLISHED" | "REJECTED";

/** `POST /api/reviews` */
export type CreateReviewRequest = {
  specialistId: string;
  rating: number;
  comment: string;
};

export type CreateReviewResponse = {
  reviewId: string;
  specialistId: string;
  rating: number;
  comment: string;
  status: ReviewStatus;
};

/** `GET /api/specialists/{specialistId}/availability/{date}` */
export type BackendDailyAvailabilitySlot = {
  start: string;
  end: string;
  isBooked: boolean;
};

export type BackendDailyAvailabilityResponse = {
  date: string;
  slots: BackendDailyAvailabilitySlot[];
};

/** `GET /api/specialists/{specialistId}/reviews` */
export type BackendSpecialistReview = {
  reviewId: string;
  specialistId?: string;
  rating: number;
  comment: string;
};
