import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/auth/useAuth";
import { SettingsTabType } from "../components/SettingsTabs";
import { ProfileFormData } from "./useProfileForm";
import { ProfileDetailsData } from "./useProfileDetailsForm";
import { fetchSpecialistSettings } from "../../services/specialistApi";

const emptyProfile: ProfileFormData = {
  avatarUrl: "",
  name: "",
  cpf: "",
  birthDate: "",
  email: "",
  phoneCountryCode: "+55",
  phone: "",
  cep: "",
  neighborhood: "",
  street: "",
  city: "",
  uf: "",
};

const emptyDetails: ProfileDetailsData = {
  role: "",
  code: "",
  price: "",
  summary: "",
  videoUrl: "",
  approach: "",
  specialties: [],
  education: "",
  detailedDescription: "",
};

export const useSettingsController = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<SettingsTabType>("personal");
  const [profileData, setProfileData] = useState<ProfileFormData>(emptyProfile);
  const [profileDetailsData, setProfileDetailsData] =
    useState<ProfileDetailsData>(emptyDetails);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      setLoading(true);
      setLoadError(false);
      try {
        const data = await fetchSpecialistSettings();
        if (cancelled) return;
        setProfileData(data.profile);
        setProfileDetailsData(data.details);
      } catch {
        if (!cancelled) {
          setLoadError(true);
          if (user) {
            setProfileData((prev) => ({
              ...prev,
              name: user.name ?? prev.name,
              email: user.email ?? prev.email,
              avatarUrl: user.avatarUrl ?? prev.avatarUrl,
            }));
          }
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [user, retryKey]);

  const onProfileSaved = useCallback((data: ProfileFormData) => {
    setProfileData(data);
  }, []);

  const onDetailsSaved = useCallback((data: ProfileDetailsData) => {
    setProfileDetailsData(data);
  }, []);

  return {
    activeTab,
    setActiveTab,
    profileData,
    profileDetailsData,
    loading,
    loadError,
    onRetry: () => setRetryKey((key) => key + 1),
    onProfileSaved,
    onDetailsSaved,
  };
};
