'use client';

import { useEffect, useRef } from 'react';

interface NarratorAudioProps {
  audioUrl: string | null;
  onEnded?: () => void;
}

export function NarratorAudio({ audioUrl, onEnded }: NarratorAudioProps) {
  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    if (audioUrl && audioRef.current) {
      audioRef.current.src = audioUrl;
      audioRef.current.play().catch((error) => {
        console.error('Error playing audio:', error);
      });
    }
  }, [audioUrl]);

  return (
    <audio
      ref={audioRef}
      onEnded={onEnded}
      className="hidden"
      controls={false}
    />
  );
}
