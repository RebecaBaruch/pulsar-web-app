
export type SpecialistType = {
  id: string;
  name: string;
  role: string;
  crm: string;
  location: string;
  rating: number;
  specialties: { label: string }[];
  reviews: number;
  approach: { label: string}[];
  price: string;
  imgSrc: string;
  about?: string;
  education: string[];
  personalDescription: string;
  /** URL do vídeo de apresentação (`presentationVideoUrl` no backend). */
  videoUrl?: string;
};