'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Play, Pause, Loader2 } from 'lucide-react';

interface VoicePlayerProps {
  audioUri: string;
  className?: string;
  // 是否自动播放（生成语音后立即播放，播放后自动清除）
  autoPlay?: boolean;
  // 自动播放完成后的回调（用于清除 shouldAutoPlay 标记）
  onAutoPlayDone?: () => void;
}

export const VoicePlayer: React.FC<VoicePlayerProps> = ({
  audioUri,
  className = '',
  autoPlay = false,
  onAutoPlayDone,
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  // 自动播放被浏览器拦截时，显示跳动提示
  const [showPlayHint, setShowPlayHint] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  // 记录是否已经尝试自动播放过
  const hasAutoPlayedRef = useRef(false);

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

  // 自动播放：当 autoPlay 为 true 且尚未尝试过时，立即尝试播放
  useEffect(() => {
    if (autoPlay && audioRef.current && !hasAutoPlayedRef.current) {
      hasAutoPlayedRef.current = true;
      // 尝试自动播放（浏览器可能拦截有声媒体的自动播放）
      audioRef.current
        .play()
        .then(() => {
          // 自动播放成功
          setIsPlaying(true);
          setShowPlayHint(false);
        })
        .catch((err) => {
          // 自动播放被浏览器策略拦截，显示跳动提示引导用户点击
          console.warn('Auto play was blocked, showing hint:', err.message);
          setShowPlayHint(true);
        })
        .finally(() => {
          // 通知父组件清除 shouldAutoPlay 标记
          if (onAutoPlayDone) onAutoPlayDone();
        });
    }
  }, [autoPlay, onAutoPlayDone]);

  const togglePlay = async () => {
    if (!audioRef.current || isLoading) return;

    // 用户手动点击后，取消提示动画
    setShowPlayHint(false);

    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      // 如果已经播放结束，从头开始
      if (audioRef.current.ended) {
        audioRef.current.currentTime = 0;
      }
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
      className={`flex items-center gap-2 p-2 rounded-full hover:bg-gray-100 transition-colors ${className} ${
        showPlayHint ? 'animate-bounce' : ''
      }`}
      disabled={isLoading}
    >
      {isLoading ? (
        <Loader2 className="w-5 h-5 animate-spin text-gray-500" />
      ) : isPlaying ? (
        <Pause className="w-5 h-5 text-pink-500" />
      ) : (
        <Play className={`w-5 h-5 text-pink-500 ${showPlayHint ? 'animate-pulse' : ''}`} />
      )}
      <div className="flex items-center gap-0.5">
        {[...Array(3)].map((_, i) => (
          <div
            key={i}
            className={`w-1 bg-pink-400 rounded-full transition-all ${
              isPlaying || showPlayHint ? 'animate-pulse' : ''
            }`}
            style={{
              height: `${8 + Math.random() * 8}px`,
              animationDelay: `${i * 100}ms`,
            }}
          />
        ))}
      </div>
      {showPlayHint && (
        <span className="text-xs text-pink-500 font-medium ml-1">点击播放语音</span>
      )}
    </button>
  );
};
