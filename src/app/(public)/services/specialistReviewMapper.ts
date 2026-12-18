import type { Review } from "../specialist/[id]/types";

export function averageRatingFromReviews(reviews: Review[]): number {
  if (reviews.length === 0) return 0;
  const sum = reviews.reduce((acc, item) => acc + item.rating, 0);
  return sum / reviews.length;
}

export function mapSpecialistReviewsResponse(data: unknown): Review[] {
  const list = Array.isArray(data) ? data : [];

  return list
    .map((raw, index) => {
      if (!raw || typeof raw !== "object") return null;
      const item = raw as Record<string, unknown>;
      const id = String(item.reviewId ?? item.id ?? index).trim();
      const rating = Number(item.rating);
      const comment = String(item.comment ?? "").trim();

      if (!id) return null;

      return {
        id,
        rating: Number.isFinite(rating) ? rating : 0,
        comment,
      } satisfies Review;
    })
    .filter((item): item is Review => item != null);
}