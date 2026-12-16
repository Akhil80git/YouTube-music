export type CategoryId = 'all' | 'pakistani' | 'indian' | 'instagram' | 'releases2026';

export type GenreField =
  | 'All'
  | 'Pop'
  | 'Hip-Hop'
  | 'Punjabi'
  | 'Sufi & Acoustic'
  | 'Bollywood'
  | 'Indie & Lo-Fi'
  | 'Electronic & Phonk'
  | 'Ghazal & Qawwali';

export type SynthProfile = 'sufi' | 'hiphop' | 'bollywood' | 'lofi' | 'phonk' | 'pop';

export interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  category: Exclude<CategoryId, 'all'>;
  genre: Exclude<GenreField, 'All'>;
  releaseYear: number;
  durationSec: number;
  coverImage?: string;
  accentHex: string;
  secondaryHex: string;
  bpm: number;
  synthProfile: SynthProfile;
  previewUrl?: string;
  playsLabel: string;
  isTrending2026?: boolean;
  searchQuery?: string;
}
