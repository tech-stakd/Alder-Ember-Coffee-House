import React, { useState } from 'react';
import { Coffee } from 'lucide-react';

interface SafeImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  priority?: boolean;
}

export function SafeImage({ src, alt, className = '', priority = false }: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#EFE7DC] via-[#E5D8C7] to-[#D8C5AE] text-[#5C4634] p-6 text-center ${className}`}
      >
        <Coffee className="w-8 h-8 opacity-60 mb-2" strokeWidth={1.5} />
        <span className="font-editorial text-lg font-medium leading-tight opacity-85 line-clamp-2">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
