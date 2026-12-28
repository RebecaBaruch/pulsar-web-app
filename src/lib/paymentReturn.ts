import { getSiteUrl } from "@/lib/site";
import { RoutesUrls } from "@/utils/enum/routes-url";

/** Header repassado ao backend Java para configurar `callback.successUrl` no Asaas. */
export const PAYMENT_SUCCESS_REDIRECT_HEADER = "X-Payment-Success-Redirect-Url";

/** URL absoluta da home do cliente após pagamento no gateway. */
export function buildPaymentSuccessRedirectUrl(origin?: string): string {
  const base = (origin ?? getSiteUrl()).replace(/\/$/, "");
  return `${base}${RoutesUrls.CLIENT_HOME}`;
}

/** No browser, preferir a origem atual (localhost/ngrok) em vez do domínio de produção. */
export function buildPaymentSuccessRedirectUrlFromBrowser(): string {
  if (typeof window !== "undefined" && window.location?.origin) {
    return buildPaymentSuccessRedirectUrl(window.location.origin);
  }
  return buildPaymentSuccessRedirectUrl();
}

/**
 * Após pagamento, o Asaas redireciona só se o `callback` foi definido na cobrança.
 * Este parâmetro força o redirect automático ao reabrir a fatura (docs Asaas).
 */
export function augmentAsaasInvoicePaymentUrl(paymentUrl: string): string {
  try {
    const parsed = new URL(paymentUrl);
    const host = parsed.hostname.toLowerCase();
    if (!host.includes("asaas")) {
      return paymentUrl;
    }
    if (parsed.searchParams.get("autoRedirect") !== "true") {
      parsed.searchParams.set("autoRedirect", "true");
    }
    return parsed.href;
  } catch {
    return paymentUrl;
  }
}