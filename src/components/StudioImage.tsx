import React, { useState } from 'react';
import { STUDIO_IMAGES } from '../data/catalog.ts';

interface StudioImageProps {
  src: string;
  alt: string;
  className?: string;
  imagePosition?: string;
  aspectClass?: string;
  label?: string;
}

export const StudioImage: React.FC<StudioImageProps> = ({
  src,
  alt,
  className = '',
  imagePosition = 'center center',
  aspectClass = 'aspect-[4/3]',
  label,
}) => {
  const [failed, setFailed] = useState(false);

  const safeSrc = src && (src.startsWith('/') || src.startsWith('https://') || src.startsWith('http://'))
    ? src
    : STUDIO_IMAGES.heroLiving;

  return (
    <div className={`relative overflow-hidden bg-[#EFEAE1] ${aspectClass} ${className}`}>
      {!failed ? (
        <img
          src={safeSrc}
          alt={alt}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailed(true)}
          style={{ objectPosition: imagePosition }}
          className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#EFEAE1] to-[#E3DDD2]">
          <svg
            width="48"
            height="48"
            viewBox="0 0 48 48"
            fill="none"
            className="text-[#9A744B] mb-3"
            aria-hidden="true"
          >
            <rect x="6" y="18" width="36" height="14" stroke="currentColor" strokeWidth="1.5" />
            <line x1="12" y1="32" x2="12" y2="40" stroke="currentColor" strokeWidth="1.5" />
            <line x1="36" y1="32" x2="36" y2="40" stroke="currentColor" strokeWidth="1.5" />
            <path d="M10 18V12C10 9.8 11.8 8 14 8H34C36.2 8 38 9.8 38 12V18" stroke="currentColor" strokeWidth="1.5" />
          </svg>
          <span className="font-editorial text-lg text-[#181715]">{label || alt}</span>
        </div>
      )}
    </div>
  );
};
