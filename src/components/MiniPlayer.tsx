import { Heart, Maximize2, Pause, Play, SkipForward } from 'lucide-react';
import type { Track } from '../types/music';
import { AlbumCover } from './AlbumCover';

interface MiniPlayerProps {
  track: Track;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  isLiked: boolean;
  onTogglePlay: () => void;
  onNext: () => void;
  onToggleLike: (track: Track) => void;
  onOpenPopup: () => void;
}

export function MiniPlayer({
  track,
  isPlaying,
  currentTime,
  duration,
  isLiked,
  onTogglePlay,
  onNext,
  onToggleLike,
  onOpenPopup,
}: MiniPlayerProps) {
  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div
      className="fixed bottom-0 left-0 right-0 z-40 bg-[#121217]/95 backdrop-blur-lg border-t border-white/[0.08]"
      role="region"
      aria-label="Mini audio player"
    >
      {/* Interactive top progress hairline */}
      <div className="w-full h-[2px] bg-white/10">
        <div
          className="h-full bg-[#FF0033] transition-[width] duration-200 ease-linear"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <div className="max-w-7xl mx-auto h-[58px] px-3 sm:px-6 flex items-center justify-between gap-3">
        {/* Tap left zone to expand Now Playing Popup */}
        <button
          type="button"
          onClick={onOpenPopup}
          className="flex items-center gap-3 min-w-0 flex-1 text-left py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF0033] rounded-lg"
          aria-label={`Open player for ${track.title}`}
        >
          <AlbumCover
            track={track}
            sizeClass="w-10 h-10"
            roundedClass="rounded-md"
            isPlaying={isPlaying}
            showEqualizer
          />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-white truncate leading-tight">
              {track.title}
            </p>
            <p className="text-xs text-zinc-400 truncate mt-0.5">
              {track.artist}
            </p>
          </div>
        </button>

        {/* Playback & Like controls */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onToggleLike(track)}
            aria-label={isLiked ? `Unlike ${track.title}` : `Like ${track.title}`}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-zinc-300 hover:text-white active:scale-95 transition-transform"
          >
            <Heart
              className={`w-5 h-5 transition-colors ${
                isLiked ? 'fill-[#FF0033] text-[#FF0033]' : 'text-zinc-300'
              }`}
            />
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'Pause' : 'Play'}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full bg-white text-black hover:bg-zinc-200 active:scale-95 transition-transform"
          >
            {isPlaying ? (
              <Pause className="w-5 h-5 fill-black" />
            ) : (
              <Play className="w-5 h-5 fill-black ml-0.5" />
            )}
          </button>

          <button
            type="button"
            onClick={onNext}
            aria-label="Next track"
            className="min-w-[44px] min-h-[44px] hidden xs:flex sm:flex items-center justify-center rounded-full text-zinc-300 hover:text-white active:scale-95 transition-transform"
          >
            <SkipForward className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={onOpenPopup}
            aria-label="Expand player popup"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-zinc-400 hover:text-white active:scale-95 transition-transform"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
