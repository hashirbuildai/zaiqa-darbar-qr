import { useState, useEffect } from 'react';
import { UtensilsCrossed } from 'lucide-react';

interface DishImageProps {
  src: string;
  fallbackSrc: string;
  alt: string;
  className?: string;
}

export function DishImage({ src, fallbackSrc, alt, className = '' }: DishImageProps) {
  const [currentSrc, setCurrentSrc] = useState(src || fallbackSrc);
  const [failedCompletely, setFailedCompletely] = useState(false);

  useEffect(() => {
    setCurrentSrc(src || fallbackSrc);
    setFailedCompletely(false);
  }, [src, fallbackSrc]);

  if (failedCompletely) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#24201C] via-[#1A1714] to-[#121110] text-[#E6A832]/70 ${className}`}
        role="img"
        aria-label={alt}
      >
        <UtensilsCrossed className="h-7 w-7 mb-1.5 opacity-80" />
        <span className="text-[11px] font-medium text-[#A89F91] px-3 text-center line-clamp-1">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={currentSrc}
      alt={alt}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => {
        if (currentSrc !== fallbackSrc && fallbackSrc) {
          setCurrentSrc(fallbackSrc);
        } else {
          setFailedCompletely(true);
        }
      }}
      className={`object-cover ${className}`}
    />
  );
}
