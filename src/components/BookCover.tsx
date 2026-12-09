import React, { useState } from 'react';

interface BookCoverProps {
  title: string;
  author: string;
  genreName?: string;
  src?: string;
  className?: string;
}

const PALETTES = [
  { bg: '#1B4332', fg: '#FAF7F2', accent: '#D8B476' },
  { bg: '#3E4E44', fg: '#F7F3EA', accent: '#E09F7D' },
  { bg: '#8C4A32', fg: '#FAF7F2', accent: '#E9D8C4' },
  { bg: '#2C3D4F', fg: '#F6F3EC', accent: '#C8B89A' },
  { bg: '#5C4D3C', fg: '#FAF7F2', accent: '#D9C3A3' },
];

function hashTitle(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) >>> 0;
  }
  return h;
}

export const BookCover: React.FC<BookCoverProps> = ({
  title,
  author,
  genreName,
  src,
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const palette = PALETTES[hashTitle(title) % PALETTES.length];

  if (src && !imgFailed) {
    return (
      <div className={`relative overflow-hidden bg-[#EFE9DD] ${className}`}>
        <img
          src={src}
          alt={`${title} by ${author}`}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative flex flex-col justify-between overflow-hidden p-5 select-none ${className}`}
      style={{ backgroundColor: palette.bg, color: palette.fg }}
    >
      {/* Subtle spine groove */}
      <div
        aria-hidden="true"
        className="absolute inset-y-0 left-0 w-3 border-r border-black/15 bg-black/15"
      />
      <div className="relative pl-2 flex items-center justify-between text-[10px] tracking-[0.16em] uppercase opacity-80">
        <span>{genreName || 'Edition'}</span>
      </div>

      {/* Minimalist literary motif */}
      <div className="relative pl-2 my-auto py-3">
        <svg
          viewBox="0 0 80 48"
          className="w-14 h-9 mb-3 opacity-85"
          fill="none"
          aria-hidden="true"
        >
          <circle cx="24" cy="24" r="16" stroke={palette.accent} strokeWidth="1.2" />
          <circle cx="44" cy="24" r="16" stroke={palette.fg} strokeWidth="1" strokeOpacity="0.6" />
          <path d="M8 24H68" stroke={palette.accent} strokeWidth="1" strokeDasharray="2 3" />
        </svg>
        <h4
          className="font-serif text-lg leading-snug font-semibold line-clamp-3"
          style={{ color: palette.fg }}
        >
          {title}
        </h4>
      </div>

      <div className="relative pl-2 pt-2 border-t border-white/15">
        <p className="text-xs tracking-wide opacity-90 truncate">{author}</p>
      </div>
    </div>
  );
};
