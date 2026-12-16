import { useState } from 'react';
import { Disc3 } from 'lucide-react';
import type { Track } from '../types/music';

interface AlbumCoverProps {
  track: Track;
  sizeClass?: string;
  roundedClass?: string;
  isPlaying?: boolean;
  showEqualizer?: boolean;
}

export function AlbumCover({
  track,
  sizeClass = 'w-12 h-12',
  roundedClass = 'rounded-lg',
  isPlaying = false,
  showEqualizer = false,
}: AlbumCoverProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const initials = track.title
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <div
      className={`relative overflow-hidden shrink-0 select-none ${sizeClass} ${roundedClass}`}
      style={{
        background: `linear-gradient(135deg, ${track.accentHex} 0%, ${track.secondaryHex} 100%)`,
      }}
    >
      {track.coverImage && !imgFailed ? (
        <img
          src={track.coverImage}
          alt={`${track.title} by ${track.artist}`}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center relative p-1.5">
          <svg
            viewBox="0 0 100 100"
            className="absolute inset-0 w-full h-full opacity-25 pointer-events-none"
            aria-hidden="true"
          >
            <circle cx="50" cy="50" r="42" fill="none" stroke="white" strokeWidth="1.2" />
            <circle cx="50" cy="50" r="30" fill="none" stroke="white" strokeWidth="0.9" />
            <circle cx="50" cy="50" r="18" fill="none" stroke="white" strokeWidth="0.9" />
          </svg>
          <Disc3 className="w-1/3 h-1/3 text-white/80 mb-0.5" aria-hidden="true" />
          <span className="font-display font-bold text-[10px] tracking-wider text-white/90 leading-none">
            {initials || '26'}
          </span>
        </div>
      )}

      {showEqualizer && isPlaying && (
        <div
          className="absolute inset-0 bg-black/50 flex items-end justify-center gap-1 pb-2.5"
          aria-hidden="true"
        >
          <span className="w-1 h-4 bg-[#FF0033] rounded-full animate-eq-1" />
          <span className="w-1 h-5 bg-white rounded-full animate-eq-2" />
          <span className="w-1 h-3.5 bg-[#FF0033] rounded-full animate-eq-3" />
        </div>
      )}
    </div>
  );
}
