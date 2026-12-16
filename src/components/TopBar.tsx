import { useEffect, useRef } from 'react';
import { Heart, Search, X } from 'lucide-react';

interface TopBarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  showLikedOnly: boolean;
  onToggleLikedView: () => void;
  likedCount: number;
  onResetHome: () => void;
}

export function TopBar({
  searchQuery,
  onSearchChange,
  showLikedOnly,
  onToggleLikedView,
  likedCount,
  onResetHome,
}: TopBarProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  return (
    <header className="sticky top-0 z-40 h-14 bg-[#060608]/92 backdrop-blur-md border-b border-white/[0.08]">
      <div className="max-w-7xl mx-auto h-full px-3 sm:px-6 flex items-center justify-between gap-2.5 sm:gap-6">
        {/* Zone 1: YouTube Music style emblem & single-line brand wordmark */}
        <button
          type="button"
          onClick={onResetHome}
          className="flex items-center gap-2 min-h-[44px] pr-1 shrink-0 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF0033] rounded-lg"
          aria-label="Go to Music Home"
        >
          <span className="w-8 h-8 rounded-full bg-[#FF0033] flex items-center justify-center shrink-0">
            <span className="w-5 h-5 rounded-full border-[1.75px] border-white flex items-center justify-center">
              <span
                className="ml-0.5 w-0 h-0 border-y-[4px] border-y-transparent border-l-[6.5px] border-l-white"
                aria-hidden="true"
              />
            </span>
          </span>
          <span className="font-display font-bold text-base sm:text-lg tracking-tight text-white">
            Music
          </span>
        </button>

        {/* Zone 2: Live Search Bar */}
        <div className="flex-1 max-w-xl">
          <div className="relative flex items-center">
            <Search
              className="w-4 h-4 text-zinc-400 absolute left-3.5 pointer-events-none"
              aria-hidden="true"
            />
            <input
              ref={inputRef}
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search Pakistani, Indian, Reels, 2026..."
              aria-label="Search songs, artists, or genres"
              className="w-full h-10 sm:h-10 pl-10 pr-10 rounded-full bg-[#15151A] border border-white/[0.08] text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-white/25 focus:bg-[#1B1B22] transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute right-1 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-full text-zinc-400 hover:text-white transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Zone 3: Liked Songs Toggle Button */}
        <button
          type="button"
          onClick={onToggleLikedView}
          aria-pressed={showLikedOnly}
          aria-label={showLikedOnly ? 'Show all songs' : 'Show liked songs'}
          className={`min-h-[44px] px-3 sm:px-4 rounded-full flex items-center gap-2 text-sm font-medium transition-all duration-150 whitespace-nowrap shrink-0 border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF0033] ${
            showLikedOnly
              ? 'bg-[#FF0033] border-[#FF0033] text-white'
              : 'bg-[#15151A] border-white/[0.08] text-zinc-200 hover:bg-[#1E1E26] hover:text-white'
          }`}
        >
          <Heart
            className={`w-4 h-4 shrink-0 ${showLikedOnly ? 'fill-white text-white' : 'text-[#FF0033] fill-[#FF0033]'}`}
          />
          <span className="hidden xs:inline sm:inline">Liked</span>
          <span className="tabular-nums text-xs font-semibold opacity-90">{likedCount}</span>
        </button>
      </div>
    </header>
  );
}
