import type { CategoryId, GenreField, SynthProfile, Track } from '../types/music';

interface ITunesResult {
  trackId: number;
  trackName: string;
  artistName: string;
  collectionName?: string;
  previewUrl?: string;
  artworkUrl100?: string;
  trackTimeMillis?: number;
  primaryGenreName?: string;
  releaseDate?: string;
}

const previewCache = new Map<string, { previewUrl?: string; artworkUrl?: string }>();

function inferGenreFromItunes(rawGenre = ''): Exclude<GenreField, 'All'> {
  const g = rawGenre.toLowerCase();
  if (g.includes('hip') || g.includes('rap')) return 'Hip-Hop';
  if (g.includes('punjabi') || g.includes('bhangra')) return 'Punjabi';
  if (g.includes('bollywood') || g.includes('indian')) return 'Bollywood';
  if (g.includes('electronic') || g.includes('dance')) return 'Electronic & Phonk';
  if (g.includes('sufi') || g.includes('folk') || g.includes('acoustic')) return 'Sufi & Acoustic';
  if (g.includes('indie') || g.includes('alternative')) return 'Indie & Lo-Fi';
  if (g.includes('ghazal') || g.includes('devotional') || g.includes('world')) return 'Ghazal & Qawwali';
  return 'Pop';
}

function inferSynthProfile(genre: Exclude<GenreField, 'All'>): SynthProfile {
  switch (genre) {
    case 'Hip-Hop':
    case 'Punjabi':
      return 'hiphop';
    case 'Sufi & Acoustic':
    case 'Ghazal & Qawwali':
      return 'sufi';
    case 'Bollywood':
      return 'bollywood';
    case 'Indie & Lo-Fi':
      return 'lofi';
    case 'Electronic & Phonk':
      return 'phonk';
    default:
      return 'pop';
  }
}

const PALETTES: Array<[string, string]> = [
  ['#FF0033', '#111827'],
  ['#D97706', '#064E3B'],
  ['#E11D48', '#1E1B4B'],
  ['#0EA5E9', '#0F172A'],
  ['#EA580C', '#18181B'],
  ['#10B981', '#064E3B'],
];

async function fetchItunes(term: string, limit = 16, timeoutMs = 3500): Promise<ITunesResult[]> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const url = `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&media=music&entity=song&limit=${limit}`;
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return [];
    const data = (await res.json()) as { results?: ITunesResult[] };
    return Array.isArray(data.results) ? data.results : [];
  } catch {
    return [];
  } finally {
    window.clearTimeout(timer);
  }
}

export async function searchLiveTracks(
  query: string,
  categoryHint: CategoryId = 'all'
): Promise<Track[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const results = await fetchItunes(trimmed, 24, 4000);
  return results
    .filter((item) => item.trackName && item.artistName)
    .map((item, idx) => {
      const genre = inferGenreFromItunes(item.primaryGenreName);
      const [accentHex, secondaryHex] = PALETTES[idx % PALETTES.length];
      const artwork = item.artworkUrl100
        ? item.artworkUrl100.replace('100x100bb', '400x400bb')
        : undefined;
      const year = item.releaseDate ? new Date(item.releaseDate).getFullYear() : 2026;

      return {
        id: `live-${item.trackId}`,
        title: item.trackName,
        artist: item.artistName,
        album: item.collectionName || '2026 Stream',
        category: categoryHint === 'all' ? 'releases2026' : categoryHint,
        genre,
        releaseYear: Number.isFinite(year) ? year : 2026,
        durationSec: item.trackTimeMillis ? Math.round(item.trackTimeMillis / 1000) : 195,
        coverImage: artwork,
        accentHex,
        secondaryHex,
        bpm: 96 + (idx % 30),
        synthProfile: inferSynthProfile(genre),
        previewUrl: item.previewUrl,
        playsLabel: 'Live stream',
        isTrending2026: year >= 2025,
      } satisfies Track;
    });
}

const DISCOVERY_TERMS: Record<CategoryId, string[]> = {
  all: ['Arijit Singh 2026', 'Talha Anjum', 'Karan Aujla', 'Anuv Jain', 'Diljit Dosanjh', 'Coke Studio Pakistan'],
  pakistani: ['Talha Anjum', 'Coke Studio Pakistan', 'Kaifi Khalil', 'Hasan Raheem', 'Atif Aslam', 'Abdul Hannan'],
  indian: ['Arijit Singh', 'Karan Aujla', 'Diljit Dosanjh', 'Hanumankind', 'Shreya Ghoshal', 'AP Dhillon'],
  instagram: ['Anuv Jain Husn', 'AUR Tu Hai Kahan', 'Shubh Cheques', 'Faheem Abdullah Ishq', 'Karan Aujla Tauba'],
  releases2026: ['Seedhe Maut', 'Ritviz', 'Rahat Fateh Ali Khan', 'Bayaan', 'Talwiinder', 'Ali Sethi'],
};

export async function fetchLiveBatchForCategory(
  category: CategoryId,
  batchIndex: number
): Promise<Track[]> {
  const terms = DISCOVERY_TERMS[category];
  const term = terms[batchIndex % terms.length];
  return searchLiveTracks(term, category);
}

export async function resolveTrackStream(
  track: Track
): Promise<{ previewUrl?: string; artworkUrl?: string }> {
  if (track.previewUrl) {
    return { previewUrl: track.previewUrl, artworkUrl: track.coverImage };
  }
  const cacheKey = track.id;
  if (previewCache.has(cacheKey)) {
    return previewCache.get(cacheKey)!;
  }

  const query = track.searchQuery || `${track.title.replace(/\(.*?\)/g, '').trim()} ${track.artist}`;
  const results = await fetchItunes(query, 3, 2500);
  const match = results.find((r) => Boolean(r.previewUrl));
  const resolved = {
    previewUrl: match?.previewUrl,
    artworkUrl: match?.artworkUrl100?.replace('100x100bb', '400x400bb'),
  };
  previewCache.set(cacheKey, resolved);
  return resolved;
}
