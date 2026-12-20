import { useState } from 'react';
import { LogoMark } from './LogoMark';

interface SafeImageProps {
  src?: string;
  alt: string;
  className?: string;
  objectPosition?: string;
  scaleClass?: string;
  loading?: 'eager' | 'lazy';
  fallbackLabel?: string;
}

export function SafeImage({
  src,
  alt,
  className = 'w-full h-full object-cover',
  objectPosition = 'center center',
  scaleClass = '',
  loading = 'lazy',
  fallbackLabel = 'Flame Tree Stables',
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className="w-full h-full bg-[#102B20] flex flex-col items-center justify-center p-6 text-center text-[#F5F0E6]">
        <LogoMark className="w-10 h-10 mb-3 opacity-80" strokeColor="#C5A46D" />
        <p className="font-serif italic text-base text-[#F5F0E6]/90">{fallbackLabel}</p>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${className} ${scaleClass} transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]`}
      style={{ objectPosition }}
    />
  );
}
