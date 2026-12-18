import { readBackendUserMeRecord } from "@/app/client-user/services/profileMapper";
import { normalizeSpecialistDetailsRaw } from "@/app/(public)/services/specialistMapper";
import { backendFetch, readBackendError } from "@/lib/api/server/backendClient";

function presentationVideoUrlFromUser(
  user: Record<string, unknown>,
): string | undefined {
  const top = user.presentationVideoUrl;
  if (typeof top === "string" && top.trim()) return top.trim();

  const presentation = user.presentation;
  if (presentation && typeof presentation === "object") {
    const nested = (presentation as Record<string, unknown>)
      .presentationVideoUrl;
    if (typeof nested === "string" && nested.trim()) return nested.trim();
  }

  return undefined;
}

export type FetchPublicSpecialistDetailsResult =
  | { ok: true; data: Record<string, unknown> }
  | { ok: false; status: number; error: string };

/**
 * Detalhe público do especialista: `GET /api/specialists/{id}` +
 * `presentationVideoUrl` de `GET /api/users/{id}` (onde o vídeo é salvo).
 */
export async function fetchPublicSpecialistDetails(
  specialistId: string,
): Promise<FetchPublicSpecialistDetailsResult> {
  const detailsRes = await backendFetch(`/api/specialists/${specialistId}`);
  if (!detailsRes.ok) {
    return {
      ok: false,
      status: detailsRes.status,
      error: await readBackendError(detailsRes),
    };
  }

  let details = normalizeSpecialistDetailsRaw(await detailsRes.json());
  if (!details) {
    return { ok: false, status: 404, error: "Especialista não encontrado" };
  }

  const userRes = await backendFetch(`/api/users/${specialistId}`);
  if (userRes.ok) {
    const user = readBackendUserMeRecord(await userRes.json());
    if (user) {
      const videoUrl = presentationVideoUrlFromUser(user);
      if (videoUrl) {
        details = {
          ...details,
          presentationVideoUrl:
            details.presentationVideoUrl ?? videoUrl,
          presentation: {
            ...details.presentation,
            presentationVideoUrl:
              details.presentation?.presentationVideoUrl ?? videoUrl,
          },
        };
      }
    }
  }

  return { ok: true, data: details as Record<string, unknown> };
}