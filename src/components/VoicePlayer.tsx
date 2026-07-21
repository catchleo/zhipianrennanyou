'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Play, Pause, Loader2 } from 'lucide-react';

interface VoicePlayerProps {
  audioUri: string;
  className?: string;
}

export const VoicePlayer: React.FC<VoicePlayerProps> = ({ audioUri, className = '' }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (audioUri) {
      audioRef.current = new Audio(audioUri);
      audioRef.current.addEventListener('ended', () => setIsPlaying(false));
      audioRef.current.addEventListener('error', () => setIsLoading(false));
    }
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, [audioUri]);

  const togglePlay = async () => {
    if (!audioRef.current || isLoading) return;

    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      try {
        setIsLoading(true);
        await audioRef.current.play();
        setIsPlaying(true);
      } catch (error) {
        console.error('Play error:', error);
      } finally {
        setIsLoading(false);
      }
    }
  };

  return (
    <button
      onClick={togglePlay}
      className={`flex items-center gap-2 p-2 rounded-full hover:bg-gray-100 transition-colors ${className}`}
      disabled={isLoading}
    >
      {isLoading ? (
        <Loader2 className="w-5 h-5 animate-spin text-gray-500" />
      ) : isPlaying ? (
        <Pause className="w-5 h-5 text-pink-500" />
      ) : (
        <Play className="w-5 h-5 text-pink-500" />
      )}
      <div className="flex items-center gap-0.5">
        {[...Array(3)].map((_, i) => (
          <div
            key={i}
            className={`w-1 bg-pink-400 rounded-full transition-all ${
              isPlaying ? 'animate-pulse' : ''
            }`}
            style={{
              height: `${8 + Math.random() * 8}px`,
              animationDelay: `${i * 100}ms`,
            }}
          />
        ))}
      </div>
    </button>
  );
};
