"use client";

import React from "react";
import SpecialistInfo from "../components/SpecialistInfo";
import BookingCard from "../components/BookingCard";
import { SpecialistDetailsViewProps } from "../types";
import ReviewSection from "../components/ReviewSection";
import InfoDetailsSection from "../components/InfoDetailsSection";
import LoginModal from "@/components/LoginModal";
import SpecialistDetailsSkeleton from "../components/SpecialistDetailsSkeleton";

export default function SpecialistDetailsView({
  loading,
  specialist,
  bookingCard,
  reviews,
  showLoginModal,
  onCloseLoginModal,
  onLoginModalSuccess,
}: SpecialistDetailsViewProps) {
  if (loading || !specialist) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <SpecialistDetailsSkeleton />
      </div>
    );
  }

  return (
    <>
      {showLoginModal && (
        <LoginModal
          onClose={onCloseLoginModal}
          onSuccess={onLoginModalSuccess}
        />
      )}
      <section className="flex w-full overflow-x-hidden min-h-screen justify-center items-start pt-8">
        <div className="flex flex-col gap-12 w-full max-w-[1000px] mx-auto">
          <div className="w-full flex flex-col md:flex-row items-start justify-between gap-8 md:gap-10">
            {/* Left Column - Profile Info */}
            <div className="w-full min-w-0 md:flex-2/5 lg:max-w-[380px]">
              <SpecialistInfo specialist={specialist} />
            </div>

            {/* Right Column - Booking Card */}
            <div className="min-w-0 md:flex-3/5 w-full md:h-full flex flex-col justify-between gap-4 bg-white md:shadow-md rounded-md md:p-4">
              <BookingCard {...bookingCard} />
            </div>
          </div>

          {reviews.length > 0 ? (
            <div className="w-full">
              <ReviewSection reviews={reviews} />
            </div>
          ) : null}

          {/* InfoDetailsSection */}
          <InfoDetailsSection {...specialist} />
        </div>
        {/* Footer is provided by (public)/layout */}
      </section>
    </>
  );
}
