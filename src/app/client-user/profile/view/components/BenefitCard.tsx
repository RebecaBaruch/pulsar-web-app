import { useAuth } from "@/auth/useAuth";
import PrimaryButton from "@/components/Buttons/PrimaryButton";
import SecondaryButton from "@/components/Buttons/SecondaryButton";
import InputField from "@/components/InputField";
import { faGift } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { clientCardClass } from "@/components/ClientPage";
import React from "react";
import { toast } from "sonner";
import {
  ClientUserApiError,
  redeemPartnerBenefitCode,
} from "../../../services/clientUserApi";

export default function BenefitCard() {
  const [benefitCode, setBenefitCode] = React.useState("");
  const [requestingCode, setRequestingCode] = React.useState(false);
  const [redeemingCode, setRedeemingCode] = React.useState(false);
  const { user } = useAuth();

  const handleRequestCode = async () => {
    if (requestingCode) return;
    setRequestingCode(true);
    try {
      const res = await fetch("/api/partners/request-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: user?.email }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Falha ao solicitar benefício");
      }
      toast.success("Se houver elegibilidade, você receberá o código por e-mail.");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Erro ao solicitar código do benefício.",
      );
    } finally {
      setRequestingCode(false);
    }
  };

  const handleRedeemCode = async () => {
    const code = benefitCode.trim();
    if (!code || redeemingCode) return;

    setRedeemingCode(true);
    try {
      await redeemPartnerBenefitCode(code);
      setBenefitCode("");
      toast.success("Benefício ativado com sucesso.");
    } catch (error) {
      toast.error(
        error instanceof ClientUserApiError
          ? error.message
          : "Não foi possível ativar o código.",
      );
    } finally {
      setRedeemingCode(false);
    }
  };

  return (
    <div
      className={`${clientCardClass} flex w-full flex-col gap-10 p-4 md:flex-row`}
    >
      <div className="flex flex-1 flex-col justify-center gap-1 text-gray-darkest">
        <div className="flex flex-row items-center gap-2">
          <FontAwesomeIcon icon={faGift} size="lg" color="blue" />
          <h3 className="text-xl font-semibold">Ative seu benefício!</h3>
        </div>
        <p className="text-xs md:text-sm">
          Solicite o código no e-mail corporativo e, em seguida, informe-o aqui
          para ativar o desconto nos pagamentos.
        </p>
      </div>
      <div className="flex flex-1 flex-col gap-3">
        <SecondaryButton
          text={requestingCode ? "Enviando…" : "Solicitar código por e-mail"}
          color="blue"
          isDisabled={requestingCode || redeemingCode}
          onClick={() => void handleRequestCode()}
        />
        <InputField
          placeholder="Código do benefício"
          type="text"
          value={benefitCode}
          onChange={(v) => setBenefitCode(v)}
        />
        <PrimaryButton
          text={redeemingCode ? "Ativando…" : "Ativar código"}
          color="blue"
          isDisabled={!benefitCode.trim() || redeemingCode || requestingCode}
          onClick={() => void handleRedeemCode()}
        />
      </div>
    </div>
  );
}