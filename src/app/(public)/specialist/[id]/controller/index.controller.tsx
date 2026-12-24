"use client";

import React from "react";
import { toast } from "sonner";
import SpecialistDetailsView from "../view/index.view";
import Tapume, { TAPUME_ERROR_DESCRIPTION } from "@/components/Tapume";
import { RoutesUrls } from "@/utils/enum/routes-url";
import { useAuth } from "@/auth/useAuth";
import { useParams, useRouter } from "next/navigation";
import type { Review } from "../types";
import {
  fetchAvailabilityDates,
  fetchAvailabilityTimes,
  fetchSpecialistById,
  fetchSpecialistReviews,
} from "../../../services/publicSpecialistApi";
import {
  averageRatingFromReviews,
  mapSpecialistReviewsResponse,
} from "../../../services/specialistReviewMapper";
import { useBooking } from "@/context/BookingContext";
import {
  formatLocalDateYmd,
  parseLocalDateYmd,
  pickDefaultAvailableDateYmd,
} from "@/utils/localDate";
import type { SpecialistType } from "@/app/(public)/find-specialist/components/SpecialistCard/type";

export default function SpecialistDetailsController() {
  return <SpecialistDetailsControllerInner />;
}

function SpecialistDetailsControllerInner() {
  const params = useParams();
  const router = useRouter();
  const specialistId = params?.id as string;
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState(false);
  const [retryKey, setRetryKey] = React.useState(0);
  const [specialist, setSpecialist] = React.useState<SpecialistType | null>(
    null,
  );
  const [selectedDate, setSelectedDate] = React.useState<Date | null>(null);
  const [selectedTime, setSelectedTime] = React.useState<string | null>(null);
  const [currentMonth, setCurrentMonth] = React.useState<Date>(new Date());
  const [availableDates, setAvailableDates] = React.useState<string[]>([]);
  const [datesLoading, setDatesLoading] = React.useState(true);
  const datesCacheRef = React.useRef(new Map<string, string[]>());
  const selectedDateRef = React.useRef<Date | null>(null);
  selectedDateRef.current = selectedDate;
  const [timeSlots, setTimeSlots] = React.useState<string[]>([]);
  const [timeLoading, setTimeLoading] = React.useState(false);
  const [reviews, setReviews] = React.useState<Review[]>([]);
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [open, setOpen] = React.useState(false);
  const closeLoginModal = () => setOpen(false);

  const handleLoginModalSuccess = React.useCallback(() => {
    datesCacheRef.current.clear();
    setSelectedDate(null);
    setSelectedTime(null);
    setTimeSlots([]);
  }, []);

  React.useEffect(() => {
    let cancelled = false;

    (async () => {
      setLoading(true);
      setLoadError(false);
      try {
        const details = await fetchSpecialistById(specialistId);
        if (!cancelled) setSpecialist(details);
      } catch {
        if (!cancelled) {
          setLoadError(true);
          setSpecialist(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [specialistId, retryKey]);

  React.useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const data = await fetchSpecialistReviews(specialistId);
        if (!cancelled) {
          setReviews(mapSpecialistReviewsResponse(data));
        }
      } catch {
        if (!cancelled) setReviews([]);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [specialistId]);

  const availabilityScope = isAuthenticated ? "auth" : "anon";

  const monthKey = React.useCallback(
    (year: number, monthIndex: number) =>
      `${specialistId}:${year}-${monthIndex}:${availabilityScope}`,
    [specialistId, availabilityScope],
  );

  const maybeAutoSelectDate = React.useCallback(
    (year: number, monthIndex: number, dates: string[]) => {
      if (!isAuthenticated || selectedDateRef.current) return;

      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const isViewingCurrentMonth =
        year === today.getFullYear() && monthIndex === today.getMonth();
      if (!isViewingCurrentMonth) return;

      const defaultYmd = pickDefaultAvailableDateYmd(dates);
      if (!defaultYmd) return;

      setSelectedTime(null);
      setTimeSlots([]);
      setTimeLoading(true);
      setSelectedDate(parseLocalDateYmd(defaultYmd));
    },
    [isAuthenticated],
  );

  const prefetchAvailabilityMonth = React.useCallback(
    (anchorYear: number, anchorMonthIndex: number) => {
      if (!isAuthenticated) return;

      const anchor = new Date(anchorYear, anchorMonthIndex, 1);
      const prefetch = async (offset: number) => {
        const d = new Date(anchor.getFullYear(), anchor.getMonth() + offset, 1);
        const y = d.getFullYear();
        const m = d.getMonth();
        const key = monthKey(y, m);
        if (datesCacheRef.current.has(key)) return;
        const dates = await fetchAvailabilityDates(specialistId, y, m);
        datesCacheRef.current.set(key, dates);
      };
      void prefetch(1);
      void prefetch(-1);
    },
    [isAuthenticated, monthKey, specialistId],
  );

  React.useEffect(() => {
    if (!specialist || authLoading) return;

    if (!isAuthenticated) {
      setAvailableDates([]);
      setDatesLoading(false);
      return;
    }

    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const key = monthKey(year, month);

    const cached = datesCacheRef.current.get(key);
    if (cached) {
      setAvailableDates(cached);
      setDatesLoading(false);
      maybeAutoSelectDate(year, month, cached);
      prefetchAvailabilityMonth(year, month);
      return;
    }

    let cancelled = false;
    setDatesLoading(true);
    setAvailableDates([]);

    fetchAvailabilityDates(specialistId, year, month)
      .then((dates) => {
        if (cancelled) return;
        datesCacheRef.current.set(key, dates);
        setAvailableDates(dates);
        setDatesLoading(false);
        maybeAutoSelectDate(year, month, dates);
        prefetchAvailabilityMonth(year, month);
      })
      .catch(() => {
        if (!cancelled) {
          setAvailableDates([]);
          setDatesLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [
    authLoading,
    currentMonth,
    isAuthenticated,
    specialist,
    specialistId,
    monthKey,
    maybeAutoSelectDate,
    prefetchAvailabilityMonth,
  ]);

  const handleSelectDate = React.useCallback((date: Date | null) => {
    setSelectedTime(null);
    if (date) {
      setTimeSlots([]);
      setTimeLoading(true);
    } else {
      setTimeSlots([]);
      setTimeLoading(false);
    }
    setSelectedDate(date);
  }, []);

  React.useEffect(() => {
    if (!isAuthenticated || !selectedDate || !specialist) {
      setTimeSlots([]);
      setTimeLoading(false);
      return;
    }

    let cancelled = false;
    const iso = formatLocalDateYmd(selectedDate);
    setTimeLoading(true);
    setTimeSlots([]);

    fetchAvailabilityTimes(specialistId, iso)
      .then((slots) => {
        if (!cancelled) setTimeSlots(slots);
      })
      .catch(() => {
        if (!cancelled) setTimeSlots([]);
      })
      .finally(() => {
        if (!cancelled) setTimeLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, selectedDate, specialist, specialistId]);

  const { setBooking } = useBooking();

  const handleSchedule = () => {
    if (!isAuthenticated) {
      setOpen(true);
      return;
    }
    if (selectedDate && selectedTime && specialist) {
      setBooking({
        specialistId,
        specialistName: specialist.name,
        specialistRole: specialist.role,
        specialistPhotoUrl: specialist.imgSrc,
        appointmentDate: formatLocalDateYmd(selectedDate),
        appointmentTime: selectedTime,
        timeZone: "São Paulo, Brasil",
      });
      router.push(`/client-user/checkout`);
    } else {
      toast.error("Selecione uma data e horário.");
    }
  };

  if (!specialist && !loading) {
    return (
      <div className="flex w-full items-center justify-center py-16">
        <div className="w-full max-w-[560px]">
          {loadError ? (
            <Tapume
              variant="error"
              size="page"
              title="Não foi possível carregar este especialista"
              description={TAPUME_ERROR_DESCRIPTION}
              action={{
                label: "Tentar novamente",
                onClick: () => setRetryKey((key) => key + 1),
              }}
            />
          ) : (
            <Tapume
              variant="notFound"
              size="page"
              title="Especialista não encontrado"
              description="Esse perfil pode ter sido removido. Veja outros profissionais disponíveis."
              action={{
                label: "Ver especialistas",
                href: RoutesUrls.FIND_SPECIALIST,
              }}
            />
          )}
        </div>
      </div>
    );
  }

  const specialistForView =
    specialist && reviews.length > 0
      ? { ...specialist, rating: averageRatingFromReviews(reviews) }
      : specialist;

  return (
    <SpecialistDetailsView
      loading={loading}
      specialist={specialistForView}
      bookingCard={{
        selectedDate,
        setSelectedDate: handleSelectDate,
        selectedTime,
        setSelectedTime,
        availableDates,
        datesLoading,
        onMonthChange: setCurrentMonth,
        timeSlots,
        timeLoading,
        isAuthenticated,
        onSchedule: handleSchedule,
      }}
      reviews={reviews}
      showLoginModal={open}
      onCloseLoginModal={closeLoginModal}
      onLoginModalSuccess={handleLoginModalSuccess}
    />
  );
}
