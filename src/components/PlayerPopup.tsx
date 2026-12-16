import { useEffect } from 'react';
import {
  ChevronDown,
  Heart,
  Pause,
  Play,
  Repeat,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { Track } from '../types/music';
import { AlbumCover } from './AlbumCover';

interface PlayerPopupProps {
  track: Track;
  queue: Track[];
  isPlaying: boolean;
  isLiveStream: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isShuffle: boolean;
  isRepeat: boolean;
  isLiked: (id: string) => boolean;
  onClose: () => void;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeek: (sec: number) => void;
  onVolumeChange: (val: number) => void;
  onToggleShuffle: () => void;
  onToggleRepeat: () => void;
  onToggleLike: (track: Track) => void;
  onSelectTrack: (track: Track) => void;
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const mins = Math.floor(sec / 60);
  const rem = Math.floor(sec % 60);
  return `${mins}:${rem.toString().padStart(2, '0')}`;
}

export function PlayerPopup({
  track,
  queue,
  isPlaying,
  isLiveStream,
  currentTime,
  duration,
  volume,
  isShuffle,
  isRepeat,
  isLiked,
  onClose,
  onTogglePlay,
  onPrev,
  onNext,
  onSeek,
  onVolumeChange,
  onToggleShuffle,
  onToggleRepeat,
  onToggleLike,
  onSelectTrack,
}: PlayerPopupProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const liked = isLiked(track.id);
  const currentIdx = queue.findIndex((t) => t.id === track.id);
  const upNext =
    currentIdx >= 0
      ? [...queue.slice(currentIdx + 1, currentIdx + 9), ...queue.slice(0, Math.max(0, 8 - (queue.length - 1 - currentIdx)))].slice(0, 8)
      : queue.slice(0, 8);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/75 backdrop-blur-md p-0 md:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`Now playing ${track.title}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-popup-in w-full md:max-w-4xl max-h-[92dvh] md:max-h-[85vh] bg-[#0F0F14] border-t md:border border-white/10 rounded-t-3xl md:rounded-3xl overflow-hidden flex flex-col shadow-2xl">
        {/* Top bar of popup */}
        <div className="flex items-center justify-between px-4 sm:px-6 pt-3 pb-2 border-b border-white/[0.06] shrink-0">
          <button
            type="button"
            onClick={onClose}
            aria-label="Minimize player"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-zinc-300 hover:text-white hover:bg-white/[0.06] transition-colors"
          >
            <ChevronDown className="w-6 h-6" />
          </button>

          <div className="text-center">
            <p className="text-xs font-medium text-zinc-400">
              {isLiveStream ? 'Audio Stream' : 'Studio Synth Mix'} · {track.releaseYear}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onToggleLike(track)}
            aria-label={liked ? 'Remove from liked songs' : 'Save to liked songs'}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-zinc-300 hover:text-white hover:bg-white/[0.06] active:scale-95 transition-transform"
          >
            <Heart
              className={`w-5 h-5 ${liked ? 'fill-[#FF0033] text-[#FF0033]' : 'text-zinc-300'}`}
            />
          </button>
        </div>

        {/* Body: Responsive 1-col mobile, 2-col desktop */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 md:grid-cols-12 gap-6 p-5 sm:p-7">
          {/* Left column: Artwork & Transport */}
          <div className="md:col-span-7 flex flex-col items-center justify-center">
            <div className="relative w-full max-w-[260px] sm:max-w-[300px] aspect-square mb-6">
              <div
                className="absolute -inset-4 rounded-3xl opacity-30 blur-2xl pointer-events-none"
                style={{ backgroundColor: track.accentHex }}
                aria-hidden="true"
              />
              <AlbumCover
                track={track}
                sizeClass="w-full h-full relative z-10 shadow-2xl"
                roundedClass="rounded-2xl"
              />
            </div>

            <div className="w-full max-w-md text-center md:text-left mb-5">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-white truncate">
                {track.title}
              </h2>
              <p className="text-sm sm:text-base text-zinc-300 mt-1 truncate">{track.artist}</p>
              <p className="text-xs text-zinc-500 mt-1 truncate">
                {track.album} · {track.genre} · {track.releaseYear}
              </p>
            </div>

            {/* Seek bar */}
            <div className="w-full max-w-md mb-5">
              <input
                type="range"
                min={0}
                max={Math.max(1, duration)}
                step={0.25}
                value={Math.min(currentTime, duration)}
                onChange={(e) => onSeek(Number(e.target.value))}
                aria-label="Seek audio position"
                className="w-full h-1.5 accent-[#FF0033] bg-white/15 rounded-full cursor-pointer"
              />
              <div className="flex items-center justify-between text-xs text-zinc-400 tabular-nums mt-1.5">
                <span>{formatTime(currentTime)}</span>
                <span>{formatTime(duration)}</span>
              </div>
            </div>

            {/* Transport Controls */}
            <div className="w-full max-w-md flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={onToggleShuffle}
                aria-pressed={isShuffle}
                aria-label="Toggle shuffle"
                className={`min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full transition-colors ${
                  isShuffle ? 'text-[#FF0033] bg-[#FF0033]/10' : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Shuffle className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={onPrev}
                aria-label="Previous track"
                className="min-w-[48px] min-h-[48px] flex items-center justify-center rounded-full text-white hover:bg-white/[0.08] active:scale-95 transition-transform"
              >
                <SkipBack className="w-6 h-6 fill-white" />
              </button>

              <button
                type="button"
                onClick={onTogglePlay}
                aria-label={isPlaying ? 'Pause' : 'Play'}
                className="w-14 h-14 flex items-center justify-center rounded-full bg-[#FF0033] text-white hover:bg-[#ff1a4b] active:scale-95 transition-transform shadow-lg shadow-[#FF0033]/25"
              >
                {isPlaying ? (
                  <Pause className="w-7 h-7 fill-white" />
                ) : (
                  <Play className="w-7 h-7 fill-white ml-0.5" />
                )}
              </button>

              <button
                type="button"
                onClick={onNext}
                aria-label="Next track"
                className="min-w-[48px] min-h-[48px] flex items-center justify-center rounded-full text-white hover:bg-white/[0.08] active:scale-95 transition-transform"
              >
                <SkipForward className="w-6 h-6 fill-white" />
              </button>

              <button
                type="button"
                onClick={onToggleRepeat}
                aria-pressed={isRepeat}
                aria-label="Toggle repeat"
                className={`min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full transition-colors ${
                  isRepeat ? 'text-[#FF0033] bg-[#FF0033]/10' : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Repeat className="w-5 h-5" />
              </button>
            </div>

            {/* Volume slider */}
            <div className="w-full max-w-md hidden sm:flex items-center gap-3 mt-5 pt-4 border-t border-white/[0.06]">
              <button
                type="button"
                onClick={() => onVolumeChange(volume > 0 ? 0 : 0.85)}
                aria-label={volume > 0 ? 'Mute' : 'Unmute'}
                className="min-w-[36px] min-h-[36px] flex items-center justify-center text-zinc-400 hover:text-white"
              >
                {volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={volume}
                onChange={(e) => onVolumeChange(Number(e.target.value))}
                aria-label="Volume"
                className="flex-1 h-1 accent-white bg-white/15 rounded-full cursor-pointer"
              />
            </div>
          </div>

          {/* Right column: Up Next Queue */}
          <div className="md:col-span-5 flex flex-col border-t md:border-t-0 md:border-l border-white/[0.06] pt-4 md:pt-0 md:pl-6">
            <h3 className="font-display text-sm font-semibold text-zinc-200 mb-3">
              Up Next
            </h3>
            <div className="space-y-1.5 overflow-y-auto max-h-[260px] md:max-h-[420px] pr-1">
              {upNext.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTrack(item)}
                  className="w-full flex items-center gap-3 p-2 rounded-xl hover:bg-white/[0.06] active:bg-white/[0.09] transition-colors text-left"
                >
                  <AlbumCover track={item} sizeClass="w-10 h-10" roundedClass="rounded-lg" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-white truncate">{item.title}</p>
                    <p className="text-xs text-zinc-400 truncate">
                      {item.artist} · {item.genre}
                    </p>
                  </div>
                  <span className="text-xs text-zinc-500 tabular-nums shrink-0">
                    {formatTime(item.durationSec)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
