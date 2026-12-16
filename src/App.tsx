import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Heart, Loader2, Play, Sparkles } from 'lucide-react';
import { playerEngine } from './audio/playerEngine';
import { AlbumCover } from './components/AlbumCover';
import { MiniPlayer } from './components/MiniPlayer';
import { PlayerPopup } from './components/PlayerPopup';
import { TopBar } from './components/TopBar';
import { TrackRow } from './components/TrackRow';
import {
  CATEGORIES,
  COVER_IMAGES,
  GENRE_FIELDS,
  INITIAL_TRACKS,
  generateInfiniteBatch,
} from './data/catalog';
import { fetchLiveBatchForCategory, searchLiveTracks } from './services/musicFeed';
import type { CategoryId, GenreField, Track } from './types/music';

const LIKES_STORAGE_KEY = 'yt_music_stream_likes_v1';

const SPOTLIGHT_COLLECTIONS: Array<{
  id: CategoryId;
  title: string;
  subtitle: string;
  image: string;
  seedTrackId: string;
}> = [
  {
    id: 'pakistani',
    title: 'Pakistani Trending 2026',
    subtitle: 'Coke Studio · Talha Anjum · Kaifi Khalil',
    image: COVER_IMAGES.pakistani,
    seedTrackId: 'pk-1',
  },
  {
    id: 'indian',
    title: 'Indian Chartbusters',
    subtitle: 'Arijit Singh · Karan Aujla · Diljit Dosanjh',
    image: COVER_IMAGES.indian,
    seedTrackId: 'in-1',
  },
  {
    id: 'instagram',
    title: 'Instagram Reels Viral',
    subtitle: 'Slowed · Phonk · Acoustic Hooks',
    image: COVER_IMAGES.instagram,
    seedTrackId: 'ig-1',
  },
];

function loadSavedLikes(): Track[] {
  try {
    const raw = localStorage.getItem(LIKES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [selectedCategory, setSelectedCategory] = useState<CategoryId>('all');
  const [selectedGenre, setSelectedGenre] = useState<GenreField>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [showLikedOnly, setShowLikedOnly] = useState(false);

  const [likedTracks, setLikedTracks] = useState<Track[]>(() => loadSavedLikes());
  const [extraTracks, setExtraTracks] = useState<Track[]>([]);
  const [liveSearchResults, setLiveSearchResults] = useState<Track[]>([]);
  const [isSearchingLive, setIsSearchingLive] = useState(false);

  const [batchIndex, setBatchIndex] = useState(0);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [isPopupOpen, setIsPopupOpen] = useState(false);
  const [isShuffle, setIsShuffle] = useState(false);
  const [isRepeat, setIsRepeat] = useState(false);

  const [playerState, setPlayerState] = useState(() => playerEngine.getSnapshot());

  const sentinelRef = useRef<HTMLDivElement>(null);
  const loadingBatchRef = useRef(false);

  // Sync audio engine state
  useEffect(() => {
    return playerEngine.subscribe(() => {
      setPlayerState(playerEngine.getSnapshot());
    });
  }, []);

  // Persist liked songs to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(LIKES_STORAGE_KEY, JSON.stringify(likedTracks));
    } catch {
      // Ignore storage quota issues gracefully
    }
  }, [likedTracks]);

  const likedIdSet = useMemo(() => new Set(likedTracks.map((t) => t.id)), [likedTracks]);

  const toggleLike = useCallback((track: Track) => {
    setLikedTracks((prev) => {
      const exists = prev.some((t) => t.id === track.id);
      if (exists) {
        return prev.filter((t) => t.id !== track.id);
      }
      return [track, ...prev];
    });
  }, []);

  // Debounced live frontend search via free iTunes Search API
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      setLiveSearchResults([]);
      setIsSearchingLive(false);
      return;
    }

    let cancelled = false;
    setIsSearchingLive(true);
    const timer = window.setTimeout(async () => {
      const results = await searchLiveTracks(trimmed, selectedCategory);
      if (!cancelled) {
        setLiveSearchResults(results);
        setIsSearchingLive(false);
      }
    }, 260);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [searchQuery, selectedCategory]);

  // Reset infinite extra pool cleanly when switching category/genre
  const handleSelectCategory = useCallback((cat: CategoryId) => {
    setShowLikedOnly(false);
    setSelectedCategory(cat);
    setExtraTracks([]);
    setBatchIndex(0);
  }, []);

  const handleSelectGenre = useCallback((genre: GenreField) => {
    setShowLikedOnly(false);
    setSelectedGenre(genre);
    setExtraTracks([]);
    setBatchIndex(0);
  }, []);

  const handleResetHome = useCallback(() => {
    setShowLikedOnly(false);
    setSelectedCategory('all');
    setSelectedGenre('All');
    setSearchQuery('');
    setExtraTracks([]);
    setBatchIndex(0);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Deduplicated visible track list
  const displayedTracks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    if (showLikedOnly) {
      return likedTracks.filter((t) => {
        if (!q) return true;
        return (
          t.title.toLowerCase().includes(q) ||
          t.artist.toLowerCase().includes(q) ||
          t.genre.toLowerCase().includes(q)
        );
      });
    }

    const combined = [...INITIAL_TRACKS, ...extraTracks];
    const filteredLocal = combined.filter((t) => {
      const catOk = selectedCategory === 'all' || t.category === selectedCategory;
      const genreOk = selectedGenre === 'All' || t.genre === selectedGenre;
      const queryOk =
        !q ||
        t.title.toLowerCase().includes(q) ||
        t.artist.toLowerCase().includes(q) ||
        t.album.toLowerCase().includes(q) ||
        t.genre.toLowerCase().includes(q);
      return catOk && genreOk && queryOk;
    });

    if (q.length >= 2 && liveSearchResults.length > 0) {
      const seen = new Set(filteredLocal.map((t) => `${t.title.toLowerCase()}|${t.artist.toLowerCase()}`));
      const uniqueLive = liveSearchResults.filter((t) => {
        const key = `${t.title.toLowerCase()}|${t.artist.toLowerCase()}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
      return [...filteredLocal, ...uniqueLive];
    }

    return filteredLocal;
  }, [
    showLikedOnly,
    likedTracks,
    extraTracks,
    selectedCategory,
    selectedGenre,
    searchQuery,
    liveSearchResults,
  ]);

  // Infinite Auto-Load on Scroll (IntersectionObserver)
  const loadNextBatch = useCallback(async () => {
    if (loadingBatchRef.current || showLikedOnly || searchQuery.trim().length >= 2) {
      return;
    }
    loadingBatchRef.current = true;
    setIsLoadingMore(true);

    const nextIdx = batchIndex;
    const proceduralBatch = generateInfiniteBatch(nextIdx, selectedCategory, selectedGenre, 12);

    // Also try fetching live trending tracks in parallel so real streams enrich the infinite scroll
    const liveBatch = await fetchLiveBatchForCategory(selectedCategory, nextIdx).catch(() => []);

    const filteredLive =
      selectedGenre === 'All'
        ? liveBatch
        : liveBatch.filter((t) => t.genre === selectedGenre);

    setExtraTracks((prev) => {
      const existingIds = new Set([...INITIAL_TRACKS, ...prev].map((t) => t.id));
      const merged = [...filteredLive.slice(0, 6), ...proceduralBatch].filter(
        (t) => !existingIds.has(t.id)
      );
      return [...prev, ...merged];
    });
    setBatchIndex((b) => b + 1);
    setIsLoadingMore(false);
    loadingBatchRef.current = false;
  }, [batchIndex, selectedCategory, selectedGenre, showLikedOnly, searchQuery]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          void loadNextBatch();
        }
      },
      { rootMargin: '320px 0px' }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [loadNextBatch]);

  // Transport controls (Next / Prev / Auto-advance)
  const playQueue = displayedTracks.length > 0 ? displayedTracks : INITIAL_TRACKS;

  const handlePlayTrack = useCallback((track: Track) => {
    void playerEngine.playTrack(track);
  }, []);

  const handleNext = useCallback(() => {
    if (playQueue.length === 0) return;
    const currentId = playerState.track?.id;
    if (isRepeat && playerState.track) {
      playerEngine.seek(0);
      playerEngine.resume();
      return;
    }
    if (isShuffle && playQueue.length > 1) {
      const randomIdx = Math.floor(Math.random() * playQueue.length);
      void playerEngine.playTrack(playQueue[randomIdx]);
      return;
    }
    const idx = playQueue.findIndex((t) => t.id === currentId);
    const nextIdx = idx >= 0 ? (idx + 1) % playQueue.length : 0;
    void playerEngine.playTrack(playQueue[nextIdx]);
  }, [playQueue, playerState.track, isRepeat, isShuffle]);

  const handlePrev = useCallback(() => {
    if (playQueue.length === 0) return;
    if (playerState.currentTime > 3) {
      playerEngine.seek(0);
      return;
    }
    const idx = playQueue.findIndex((t) => t.id === playerState.track?.id);
    const prevIdx = idx > 0 ? idx - 1 : playQueue.length - 1;
    void playerEngine.playTrack(playQueue[prevIdx]);
  }, [playQueue, playerState.track, playerState.currentTime]);

  useEffect(() => {
    playerEngine.setOnEnded(handleNext);
  }, [handleNext]);

  const activeCategoryLabel =
    CATEGORIES.find((c) => c.id === selectedCategory)?.label ?? 'All 2026';

  return (
    <div className="min-h-screen bg-[#060608] text-white flex flex-col">
      {/* Top Bar: Brand + Live Search Bar + Liked Button */}
      <TopBar
        searchQuery={searchQuery}
        onSearchChange={(val) => {
          setSearchQuery(val);
        }}
        showLikedOnly={showLikedOnly}
        onToggleLikedView={() => setShowLikedOnly((v) => !v)}
        likedCount={likedTracks.length}
        onResetHome={handleResetHome}
      />

      <main
        className={`flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 pt-4 sm:pt-6 ${
          playerState.track ? 'pb-24' : 'pb-12'
        }`}
      >
        {/* Interactive Category Tabs */}
        {!showLikedOnly && (
          <section aria-label="Music categories" className="mb-4">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              {CATEGORIES.map((cat) => {
                const active = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleSelectCategory(cat.id)}
                    aria-pressed={active}
                    className={`min-h-[40px] px-4 rounded-xl text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 ${
                      active
                        ? 'bg-white text-black'
                        : 'bg-[#14141A] text-zinc-300 hover:bg-[#1E1E26] hover:text-white border border-white/[0.07]'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>

            {/* Secondary Field / Genre Filter */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar mt-2.5 pb-1">
              {GENRE_FIELDS.map((genre) => {
                const active = selectedGenre === genre;
                return (
                  <button
                    key={genre}
                    type="button"
                    onClick={() => handleSelectGenre(genre)}
                    aria-pressed={active}
                    className={`min-h-[34px] px-3 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 ${
                      active
                        ? 'bg-[#FF0033] text-white'
                        : 'bg-transparent text-zinc-400 hover:text-white hover:bg-white/[0.06]'
                    }`}
                  >
                    {genre === 'All' ? 'All Fields' : genre}
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* Spotlight Collections (Shown on Home when not searching) */}
        {!showLikedOnly && selectedCategory === 'all' && selectedGenre === 'All' && !searchQuery.trim() && (
          <section aria-label="Trending spotlights" className="mb-7">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
              {SPOTLIGHT_COLLECTIONS.map((col) => {
                const seedTrack = INITIAL_TRACKS.find((t) => t.id === col.seedTrackId);
                return (
                  <div
                    key={col.id}
                    className="group relative h-36 sm:h-44 rounded-2xl overflow-hidden border border-white/10 bg-[#121217]"
                  >
                    <img
                      src={col.image}
                      alt={col.title}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                    <div
                      className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-black/15"
                      aria-hidden="true"
                    />
                    <div className="absolute inset-0 p-4 flex items-end justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => handleSelectCategory(col.id)}
                        className="min-w-0 text-left flex-1 focus-visible:outline-none"
                      >
                        <h2 className="font-display text-base sm:text-lg font-bold text-white truncate">
                          {col.title}
                        </h2>
                        <p className="text-xs text-zinc-300 truncate mt-0.5">{col.subtitle}</p>
                      </button>

                      {seedTrack && (
                        <button
                          type="button"
                          onClick={() => {
                            handlePlayTrack(seedTrack);
                            setIsPopupOpen(true);
                          }}
                          aria-label={`Play ${col.title}`}
                          className="w-11 h-11 rounded-full bg-[#FF0033] text-white flex items-center justify-center shrink-0 hover:bg-[#ff1a4b] active:scale-95 transition-transform shadow-lg"
                        >
                          <Play className="w-5 h-5 fill-white ml-0.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Section Heading */}
        <div className="flex items-center justify-between gap-4 mb-3.5">
          <div className="min-w-0">
            <h1 className="font-display text-xl sm:text-2xl font-bold text-white tracking-tight truncate">
              {showLikedOnly
                ? 'Liked Songs'
                : searchQuery.trim()
                  ? `Results for "${searchQuery.trim()}"`
                  : activeCategoryLabel}
            </h1>
            <p className="text-xs sm:text-sm text-zinc-400 mt-0.5">
              {showLikedOnly
                ? `${likedTracks.length} saved tracks on this device`
                : selectedGenre === 'All'
                  ? '2026 releases across every genre · Tap any track for instant playback'
                  : `${selectedGenre} · 2026 trending tracks`}
            </p>
          </div>

          {showLikedOnly && (
            <button
              type="button"
              onClick={() => setShowLikedOnly(false)}
              className="min-h-[40px] px-4 rounded-xl bg-[#16161C] border border-white/10 text-xs sm:text-sm font-medium text-white hover:bg-[#1E1E26] shrink-0 whitespace-nowrap"
            >
              Browse All
            </button>
          )}
        </div>

        {/* Searching indicator */}
        {isSearchingLive && (
          <div className="flex items-center gap-2 text-xs text-zinc-400 mb-3">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#FF0033]" />
            <span>Searching live catalog...</span>
          </div>
        )}

        {/* Empty State for Liked Songs or Empty Search */}
        {displayedTracks.length === 0 ? (
          <div className="rounded-2xl bg-[#101014] border border-white/[0.08] p-8 sm:p-12 text-center my-6">
            <div className="w-12 h-12 rounded-full bg-[#191920] flex items-center justify-center mx-auto mb-3">
              {showLikedOnly ? (
                <Heart className="w-5 h-5 text-[#FF0033]" />
              ) : (
                <Sparkles className="w-5 h-5 text-zinc-400" />
              )}
            </div>
            <h2 className="font-display text-lg font-semibold text-white">
              {showLikedOnly ? 'No liked songs yet' : 'No matching songs found'}
            </h2>
            <p className="text-sm text-zinc-400 mt-1 max-w-md mx-auto">
              {showLikedOnly
                ? 'Tap the heart button on any Pakistani, Indian, Reels, or 2026 track to save it here permanently.'
                : 'Try another song title, artist name, or switch back to All Fields.'}
            </p>
            <button
              type="button"
              onClick={handleResetHome}
              className="mt-5 min-h-[44px] px-5 rounded-full bg-[#FF0033] text-white text-sm font-medium hover:bg-[#ff1a4b] transition-colors"
            >
              Explore 2026 Trending
            </button>
          </div>
        ) : (
          /* Responsive Multi-Column Music Grid (1 col mobile, 2 col tablet, 3 col desktop) */
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5 sm:gap-3">
            {displayedTracks.map((track) => (
              <TrackRow
                key={track.id}
                track={track}
                isCurrent={playerState.track?.id === track.id}
                isPlaying={playerState.isPlaying}
                isLiked={likedIdSet.has(track.id)}
                onPlay={handlePlayTrack}
                onToggleLike={toggleLike}
                onOpenPopup={() => setIsPopupOpen(true)}
              />
            ))}
          </div>
        )}

        {/* Infinite Auto-Load Sentinel */}
        {!showLikedOnly && searchQuery.trim().length < 2 && (
          <div ref={sentinelRef} className="py-8 flex items-center justify-center">
            {isLoadingMore ? (
              <div className="flex items-center gap-2.5 text-sm text-zinc-400">
                <Loader2 className="w-4 h-4 animate-spin text-[#FF0033]" />
                <span>Loading more 2026 songs...</span>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => void loadNextBatch()}
                className="min-h-[40px] px-5 rounded-full bg-[#14141A] border border-white/[0.08] text-xs font-medium text-zinc-300 hover:text-white hover:bg-[#1C1C24] transition-colors"
              >
                Load more tracks
              </button>
            )}
          </div>
        )}
      </main>

      {/* Bottom Floating Mini-Player Dock */}
      {playerState.track && !isPopupOpen && (
        <MiniPlayer
          track={playerState.track}
          isPlaying={playerState.isPlaying}
          currentTime={playerState.currentTime}
          duration={playerState.duration}
          isLiked={likedIdSet.has(playerState.track.id)}
          onTogglePlay={() => playerEngine.togglePlayPause()}
          onNext={handleNext}
          onToggleLike={toggleLike}
          onOpenPopup={() => setIsPopupOpen(true)}
        />
      )}

      {/* Smooth Now Playing Popup Modal */}
      {playerState.track && isPopupOpen && (
        <PlayerPopup
          track={playerState.track}
          queue={playQueue}
          isPlaying={playerState.isPlaying}
          isLiveStream={playerState.isLiveStream}
          currentTime={playerState.currentTime}
          duration={playerState.duration}
          volume={playerState.volume}
          isShuffle={isShuffle}
          isRepeat={isRepeat}
          isLiked={(id) => likedIdSet.has(id)}
          onClose={() => setIsPopupOpen(false)}
          onTogglePlay={() => playerEngine.togglePlayPause()}
          onPrev={handlePrev}
          onNext={handleNext}
          onSeek={(sec) => playerEngine.seek(sec)}
          onVolumeChange={(vol) => playerEngine.setVolume(vol)}
          onToggleShuffle={() => setIsShuffle((s) => !s)}
          onToggleRepeat={() => setIsRepeat((r) => !r)}
          onToggleLike={toggleLike}
          onSelectTrack={handlePlayTrack}
        />
      )}
    </div>
  );
}
