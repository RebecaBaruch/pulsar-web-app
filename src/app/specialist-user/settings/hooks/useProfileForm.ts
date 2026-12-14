import { useState, useMemo, useEffect } from "react";

export interface ProfileFormData {
  // personal data
  avatarUrl: string;
  name: string;
  cpf: string;
  birthDate: string;
  email: string;
  phoneCountryCode: string;
  phone: string;
  // address data
  cep: string;
  neighborhood: string;
  street: string;
  city: string;
  uf: string;
}

type UseProfileFormOptions = {
  onProfileSaved?: (data: ProfileFormData) => void;
};

export const useProfileForm = (
  initialData: ProfileFormData,
  options?: UseProfileFormOptions,
) => {
  const [formData, setFormData] = useState<ProfileFormData>(initialData);
  const [savedData, setSavedData] = useState<ProfileFormData>(initialData);
  const [shouldValidate, setShouldValidate] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);

  useEffect(() => {
    setFormData(initialData);
    setSavedData(initialData);
    setShouldValidate(false);
  }, [initialData]);

  const isDirty = useMemo(() => {
    return JSON.stringify(formData) !== JSON.stringify(savedData);
  }, [formData, savedData]);

  const handleChange = (field: keyof ProfileFormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleReset = () => {
    setFormData(savedData);
    setShouldValidate(false);
  };

  const handleAvatarUpload = async (file: File) => {
    if (isUploadingAvatar || isSubmitting) return;

    setIsUploadingAvatar(true);
    try {
      const { readImageFileAsDataUrl, stripDataUrlBase64 } = await import(
        "@/utils/image-file-to-base64"
      );
      const { uploadSpecialistProfilePhoto } = await import(
        "../../services/specialistApi"
      );

      const dataUrl = await readImageFileAsDataUrl(file);
      const base64Image = stripDataUrlBase64(dataUrl);
      await uploadSpecialistProfilePhoto(base64Image);

      const { fetchSpecialistSettings } = await import(
        "../../services/specialistApi"
      );
      let avatarUrl = dataUrl;
      try {
        const refreshed = await fetchSpecialistSettings();
        if (refreshed.profile.avatarUrl?.trim()) {
          avatarUrl = refreshed.profile.avatarUrl;
        }
      } catch {
        // Preview local se o GET falhar após o PUT.
      }

      const withAvatar = (prev: ProfileFormData): ProfileFormData => ({
        ...prev,
        avatarUrl,
      });
      setFormData((prev) => {
        const next = withAvatar(prev);
        options?.onProfileSaved?.(next);
        return next;
      });
      setSavedData(withAvatar);

      const { toast } = await import("sonner");
      toast.success("Foto de perfil atualizada.");
    } catch (error) {
      console.error("Erro ao enviar foto:", error);
      const { toast } = await import("sonner");
      const message =
        error instanceof Error && error.message
          ? error.message
          : "Não foi possível enviar a foto agora.";
      toast.error(message);
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isSubmitting) return;

    setShouldValidate(true);

    const { profileFormCanSave, validateProfileForm } = await import(
      "@/app/client-user/profile/profile-form-validation"
    );
    const fieldErrors = validateProfileForm(formData);
    if (!profileFormCanSave(formData)) {
      const { toast } = await import("sonner");
      const firstError =
        Object.values(fieldErrors).find(Boolean) ??
        "Corrija os campos destacados antes de salvar.";
      toast.error(firstError);
      return;
    }

    if (!isDirty) return;

    setIsSubmitting(true);
    try {
      const { saveSpecialistPersonalProfile } = await import(
        "../../services/specialistApi"
      );
      const { profileFormMatchesAttempt } = await import(
        "../../services/settingsProfileMapper"
      );
      const { fetchSpecialistSettings } = await import(
        "../../services/specialistApi"
      );
      const attempted = formData;
      await saveSpecialistPersonalProfile(attempted);

      let next = attempted;
      try {
        const refreshed = await fetchSpecialistSettings();
        next = refreshed.profile;
        if (attempted.birthDate?.trim() && !next.birthDate?.trim()) {
          next = { ...next, birthDate: attempted.birthDate };
        }
      } catch {
        // Mantém o formulário; comparação pode falhar se o GET não refletir o PATCH.
      }

      setFormData(next);
      setSavedData(next);
      setShouldValidate(false);
      options?.onProfileSaved?.(next);
      const { toast } = await import("sonner");
      const matches = profileFormMatchesAttempt(next, attempted, {
        ignoreBirthDate: true,
      });
      if (matches) {
        toast.success("Perfil atualizado com sucesso.");
      } else {
        toast.warning(
          "O servidor aceitou o envio, mas os dados lidos em seguida não batem com o que você salvou. Confira nome, telefone e endereço após recarregar a página; se voltar ao antigo, o PATCH pode não ter persistido no backend.",
        );
      }
    } catch (error) {
      console.error("Erro ao salvar perfil:", error);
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
    isDirty,
    shouldValidate,
    isSubmitting,
    isUploadingAvatar,
    handleChange,
    handleReset,
    handleSubmit,
    handleAvatarUpload,
  };
};