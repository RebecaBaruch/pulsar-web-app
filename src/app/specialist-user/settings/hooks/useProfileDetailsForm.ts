import { useState, useEffect, useMemo } from "react";

export interface ProfileDetailsData {
  role: string;
  code: string;
  price: string;
  summary: string;
  videoUrl: string;
  approach: string;
  specialties: string[];
  education: string;
  detailedDescription: string;
}

type UseProfileDetailsFormOptions = {
  onDetailsSaved?: (data: ProfileDetailsData) => void;
};

export const useProfileDetailsForm = (
  initialData: ProfileDetailsData,
  options?: UseProfileDetailsFormOptions,
) => {
  const [formData, setFormData] = useState<ProfileDetailsData>(initialData);
  const [savedData, setSavedData] = useState<ProfileDetailsData>(initialData);
  const [newSpecialty, setNewSpecialty] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setFormData(initialData);
    setSavedData(initialData);
  }, [initialData]);

  const isDirty = useMemo(() => {
    return JSON.stringify(formData) !== JSON.stringify(savedData);
  }, [formData, savedData]);

  const handleChange = <K extends keyof ProfileDetailsData>(
    field: K,
    value: ProfileDetailsData[K],
  ) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleAddSpecialty = () => {
    const trimmed = newSpecialty.trim();
    if (trimmed && !formData.specialties.includes(trimmed)) {
      handleChange("specialties", [...formData.specialties, trimmed]);
      setNewSpecialty("");
    }
  };

  const handleRemoveSpecialty = (itemToRemove: string) => {
    handleChange(
      "specialties",
      formData.specialties.filter((item) => item !== itemToRemove),
    );
  };

  const handleReset = () => {
    setFormData(savedData);
    setNewSpecialty("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || !isDirty) return;

    setIsSubmitting(true);
    try {
      const { validateSpecialistProfileDetailsLimits } = await import(
        "../../services/specialistProfileLimits"
      );
      const limitError = validateSpecialistProfileDetailsLimits(formData);
      if (limitError) {
        const { toast } = await import("sonner");
        toast.error(limitError);
        return;
      }

      const { saveSpecialistProfileDetails } = await import(
        "../../services/specialistApi"
      );
      const { profileDetailsMatchesAttempt } = await import(
        "../../services/settingsProfileMapper"
      );
      const { fetchSpecialistSettings } = await import(
        "../../services/specialistApi"
      );

      const attempted = formData;
      await saveSpecialistProfileDetails(attempted);

      let next = attempted;
      try {
        const refreshed = await fetchSpecialistSettings();
        next = refreshed.details;
      } catch {
        // Mantém o formulário se o GET falhar após o PATCH.
      }

      setFormData(next);
      setSavedData(next);
      options?.onDetailsSaved?.(next);

      const { toast } = await import("sonner");
      if (profileDetailsMatchesAttempt(next, attempted)) {
        toast.success("Perfil de atendimento atualizado.");
      } else {
        toast.warning(
          "O servidor aceitou o envio, mas os dados lidos em seguida não batem com o que você salvou. Recarregue a página para conferir.",
        );
      }
    } catch (error) {
      console.error("Erro ao salvar perfil de atendimento:", error);
      const { toast } = await import("sonner");
      const message =
        error instanceof Error && error.message
          ? error.message
          : "Não foi possível salvar agora. Tente novamente.";
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    formData,
    newSpecialty,
    isDirty,
    isSubmitting,
    setNewSpecialty,
    handleChange,
    handleAddSpecialty,
    handleRemoveSpecialty,
    handleReset,
    handleSubmit,
  };
};