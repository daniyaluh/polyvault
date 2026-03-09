"use client";

import { useRef } from "react";

interface VFXPlayerProps {
  src: string;
  poster?: string;
  className?: string;
}

export function VFXPlayer({ src, poster, className }: VFXPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  return (
    <div className={className}>
      <video
        ref={videoRef}
        src={src}
        poster={poster}
        controls
        loop
        muted
        playsInline
        className="h-full w-full rounded-lg object-cover"
      />
    </div>
  );
}
