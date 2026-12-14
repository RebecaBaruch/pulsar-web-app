import { formatPhone } from "@/utils/input-formatting";
import { phoneCountryCodes } from "@/utils/phone-country-codes";
import { normalizeBrazilPhoneDigits, phoneDigitsOnly } from "@/utils/phone-intl-br";

export const DEFAULT_PHONE_COUNTRY_CODE = "+55";

export function combinePhoneStorage(
  countryCode: string,
  nationalPhone: string,
): string {
  const code = countryCode.replace(/\D/g, "");
  const local = nationalPhone.replace(/\D/g, "");
  return `${code}${local}`;
}

function storageDigits(value: string | undefined): string {
  if (!value?.trim()) return "";
  const compact = value.trim();
  const digits = phoneDigitsOnly(compact);
  if (compact.includes("+") || digits.length > 11) {
    return normalizeBrazilPhoneDigits(compact);
  }
  return digits;
}

/** Separa telefone salvo no backend (só dígitos ou +55 …) em código do país e número local. */
export function splitPhoneStorage(
  stored: string | undefined,
  defaultCountryCode = DEFAULT_PHONE_COUNTRY_CODE,
): { countryCode: string; nationalPhone: string } {
  const digits = storageDigits(stored);
  if (!digits) {
    return { countryCode: defaultCountryCode, nationalPhone: "" };
  }

  const knownCodes = [...phoneCountryCodes]
    .map((entry) => entry.value.replace(/\D/g, ""))
    .sort((a, b) => b.length - a.length);

  for (const code of knownCodes) {
    if (digits.startsWith(code) && digits.length > code.length + 1) {
      return {
        countryCode: `+${code}`,
        nationalPhone: formatPhone(digits.slice(code.length)),
      };
    }
  }

  if (digits.length <= 11) {
    return {
      countryCode: defaultCountryCode,
      nationalPhone: formatPhone(digits),
    };
  }

  return {
    countryCode: defaultCountryCode,
    nationalPhone: formatPhone(digits.slice(-11)),
  };
}