export type CategoryId = 'all' | 'sites' | 'ai-bots' | 'apps' | 'video';

export interface ProfileContacts {
  telegram: string;
  max: string;
  email: string;
  profi: string;
  github: string;
}

export interface ProfileData {
  name: string;
  lastName: string;
  firstName: string;
  shortName: string;
  monogram: string;
  city: string;
  country: string;
  timezone: string;
  hourlyRate: string;
  role: string;
  summary: string;
  teamNote: string;
  defaultBaseUrl: string;
  utmEnabled: boolean;
  utmParam: string;
  contacts: ProfileContacts;
}

export interface CaseScreen {
  src: string;
  label: string;
  device: 'browser' | 'phone';
  alt: string;
}

export interface CaseSlide {
  id: 'summary' | 'problem' | 'ui' | 'tech' | 'result';
  chapter: string;
  heading: string;
  body: string;
  points?: string[];
}

export interface CasePrototype {
  path: string;
  label: string;
}

export interface CaseVideo {
  src: string;
  poster: string;
  label: string;
}

export interface FlagshipCase {
  slug: string;
  category: Exclude<CategoryId, 'all'>;
  categoryLabel: string;
  title: string;
  subtitle: string;
  badge: string;
  badgeTone: 'ok' | 'accent' | 'neutral';
  role: string;
  liveUrl: string;
  liveLabel: string;
  qrTitle: string;
  qrSubtitle: string;
  showInQr: boolean;
  deviceFrame: 'browser' | 'phone' | 'hybrid';
  prototype?: CasePrototype;
  video?: CaseVideo;
  facts: string[];
  screens: CaseScreen[];
  slides: CaseSlide[];
}

export interface GalleryItem {
  src: string;
  label: string;
  alt: string;
}

export interface MoreProject {
  slug: string;
  category: Exclude<CategoryId, 'all'>;
  categoryLabel: string;
  title: string;
  subtitle: string;
  description: string;
  tags: string[];
  diagram?: 'route' | 'audio' | 'desk' | 'shield' | 'video';
  gallery: GalleryItem[];
}

export interface CasesData {
  categories: Array<{ id: CategoryId; label: string }>;
  flagships: FlagshipCase[];
  moreProjects: MoreProject[];
}
