import { Heart, Maximize2, Pause, Play } from 'lucide-react';
import type { Track } from '../types/music';
import { AlbumCover } from './AlbumCover';

interface TrackRowProps {
  track: Track;
  isCurrent: boolean;
  isPlaying: boolean;
  isLiked: boolean;
  onPlay: (track: Track) => void;
  onToggleLike: (track: Track) => void;
  onOpenPopup: () => void;
}

function formatDuration(sec: number): string {
  const mins = Math.floor(sec / 60);
  const rem = Math.floor(sec % 60);
  return `${mins}:${rem.toString().padStart(2, '0')}`;
}

export function TrackRow({
  track,
  isCurrent,
  isPlaying,
  isLiked,
  onPlay,
  onToggleLike,
  onOpenPopup,
}: TrackRowProps) {
  const activePlaying = isCurrent && isPlaying;

  return (
    <div
      className={`group flex items-center gap-3 p-2.5 sm:p-3 rounded-2xl border transition-all duration-150 ${
        isCurrent
          ? 'bg-[#1A1A22] border-white/15'
          : 'bg-[#101014] border-white/[0.06] hover:bg-[#17171E] hover:border-white/10'
      }`}
    >
      {/* Main clickable play region */}
      <button
        type="button"
        onClick={() => onPlay(track)}
        className="flex items-center gap-3.5 min-w-0 flex-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF0033] rounded-xl"
        aria-label={activePlaying ? `Pause ${track.title}` : `Play ${track.title} by ${track.artist}`}
      >
        <div className="relative shrink-0">
          <AlbumCover
            track={track}
            sizeClass="w-13 h-13 sm:w-14 sm:h-14"
            roundedClass="rounded-xl"
            isPlaying={activePlaying}
            showEqualizer
          />
          {!activePlaying && (
            <span
              className={`absolute inset-0 rounded-xl bg-black/45 flex items-center justify-center transition-opacity duration-150 ${
                isCurrent ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
              }`}
              aria-hidden="true"
            >
              <Play className="w-5 h-5 text-white fill-white ml-0.5" />
            </span>
          )}
          {activePlaying && (
            <span
              className="sr-only"
              aria-live="polite"
            >
              Playing
            </span>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <p
            className={`text-sm sm:text-[15px] font-semibold truncate leading-snug ${
              isCurrent ? 'text-[#FF0033]' : 'text-white'
            }`}
          >
            {track.title}
          </p>
          <p className="text-xs sm:text-[13px] text-zinc-300 truncate mt-0.5">
            {track.artist}
          </p>
          <div className="flex items-center gap-1.5 text-[11px] sm:text-xs text-zinc-500 mt-1 truncate">
            <span className="truncate">{track.genre}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums shrink-0">{track.releaseYear}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums shrink-0">{formatDuration(track.durationSec)}</span>
          </div>
        </div>
      </button>

      {/* Right actions: Expand popup (when current) + Like button */}
      <div className="flex items-center gap-0.5 shrink-0">
        {isCurrent && (
          <button
            type="button"
            onClick={onOpenPopup}
            aria-label="Open player popup"
            className="min-w-[40px] min-h-[44px] flex items-center justify-center rounded-full text-zinc-300 hover:text-white hover:bg-white/[0.06] transition-colors"
          >
            {activePlaying ? (
              <Maximize2 className="w-4 h-4" />
            ) : (
              <Pause className="w-4 h-4" />
            )}
          </button>
        )}

        <button
          type="button"
          onClick={() => onToggleLike(track)}
          aria-pressed={isLiked}
          aria-label={isLiked ? `Remove ${track.title} from likes` : `Save ${track.title} to likes`}
          className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-zinc-400 hover:text-white hover:bg-white/[0.06] active:scale-90 transition-transform"
        >
          <Heart
            className={`w-5 h-5 transition-colors duration-150 ${
              isLiked ? 'fill-[#FF0033] text-[#FF0033]' : 'text-zinc-400'
            }`}
          />
        </button>
      </div>
    </div>
  );
}
