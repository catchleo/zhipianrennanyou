'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Play, Pause, Loader2 } from 'lucide-react';
import { getAudioContext, unlockAudio } from '@/utils/audioUnlock';

interface VoicePlayerProps {
  audioUri: string;
  className?: string;
  // 是否自动播放（生成语音后立即播放，播放后自动清除）
  autoPlay?: boolean;
  // 自动播放完成后的回调（用于清除 shouldAutoPlay 标记）
  onAutoPlayDone?: () => void;
}

/**
 * 语音播放器
 *
 * 为什么不用 HTMLAudioElement.play() 自动播放：
 * 浏览器 Autoplay Policy 会拦截脱离用户手势的有声媒体播放，而 TTS 返回在
 * 发送消息 20~30 秒后，早已脱离手势；即使把 <audio> 接入 WebAudio
 * （MediaElementSourceNode），Chrome 对媒体元素源仍套用 autoplay 限制。
 *
 * 解法：把音频解码为 AudioBuffer，用 AudioBufferSourceNode 播放。
 * 纯 Web Audio 音源只受 AudioContext 状态管控——context 已在用户点发送时的
 * 手势中 resume 为 running，之后任意时刻 BufferSource.start() 都能正常出声。
 */
export const VoicePlayer: React.FC<VoicePlayerProps> = ({
  audioUri,
  className = '',
  autoPlay = false,
  onAutoPlayDone,
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  // 自动播放失败时，显示跳动提示引导用户点击
  const [showPlayHint, setShowPlayHint] = useState(false);

  // —— Web Audio 播放内核（全部放 ref，避免重渲染打断播放）——
  const bufferRef = useRef<AudioBuffer | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);
  const startedAtRef = useRef(0); // 本次（重新）开始播放时的 ctx.currentTime
  const offsetRef = useRef(0); // 暂停/恢复时的播放偏移（秒）
  const playingRef = useRef(false);
  const hasAutoPlayedRef = useRef(false);
  const uriRef = useRef(audioUri);

  /** 停止当前 source；suppressEnded=true 表示是手动暂停，不要触发"播放结束"UI */
  const stopSource = useCallback((suppressEnded: boolean) => {
    const src = sourceRef.current;
    if (src) {
      // 先摘掉 onended，避免 stop() 触发结束回调污染状态
      src.onended = null;
      try {
        src.stop();
      } catch {
        /* 未开始或已停止，忽略 */
      }
      try {
        src.disconnect();
      } catch {
        /* ignore */
      }
      sourceRef.current = null;
    }
    if (suppressEnded) {
      playingRef.current = false;
    }
  }, []);

  /** 从 offsetRef 位置创建并启动一个新的 BufferSource */
  const startSource = useCallback((ctx: AudioContext, buffer: AudioBuffer) => {
    // 防御性：若已有 source（如 StrictMode 双调用竞态），先掐掉避免双重声音
    if (sourceRef.current) {
      sourceRef.current.onended = null;
      try {
        sourceRef.current.stop();
      } catch {
        /* ignore */
      }
      sourceRef.current = null;
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.onended = () => {
      // 自然播放完毕（手动暂停走 stopSource(true)，已提前摘回调）
      if (sourceRef.current === source) sourceRef.current = null;
      playingRef.current = false;
      offsetRef.current = 0;
      setIsPlaying(false);
    };
    const startOffset = Math.min(offsetRef.current, Math.max(buffer.duration - 0.01, 0));
    source.start(0, startOffset);
    startedAtRef.current = ctx.currentTime;
    sourceRef.current = source;
    playingRef.current = true;
    setIsPlaying(true);
  }, []);

  /** data URI → AudioBuffer（结果缓存） */
  const loadBuffer = useCallback(async (uri: string): Promise<AudioBuffer | null> => {
    const ctx = getAudioContext();
    if (!ctx) return null;
    try {
      const response = await fetch(uri);
      const arrayBuffer = await response.arrayBuffer();
      return await ctx.decodeAudioData(arrayBuffer);
    } catch (error) {
      console.error('TTS audio decode failed:', error);
      return null;
    }
  }, []);

  /** 播放内核：解锁 context → 确保解码 → resume → 从偏移处开播 */
  const play = useCallback(async (): Promise<boolean> => {
    const ctx = getAudioContext();
    if (!ctx || playingRef.current) return playingRef.current;

    unlockAudio();
    setIsLoading(true);
    try {
      if (!bufferRef.current) {
        const buffer = await loadBuffer(uriRef.current);
        if (!buffer) return false;
        bufferRef.current = buffer;
      }

      // context 仍挂起（极少数情况，如没有有效手势）则尝试恢复，
      // 恢复失败就不要静默假播——交回调用方显示手动播放提示
      if (ctx.state !== 'running') {
        try {
          await ctx.resume();
        } catch {
          /* ignore */
        }
      }
      if (ctx.state !== 'running') return false;

      startSource(ctx, bufferRef.current);
      setShowPlayHint(false);
      return true;
    } catch (error) {
      console.error('TTS play failed:', error);
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [loadBuffer, startSource]);

  // 切到新音频（或 StrictMode 重挂载）时复位全部播放状态
  useEffect(() => {
    uriRef.current = audioUri;
    bufferRef.current = null;
    offsetRef.current = 0;
    playingRef.current = false;
    hasAutoPlayedRef.current = false;
    setIsPlaying(false);
    setShowPlayHint(false);

    return () => {
      const src = sourceRef.current;
      if (src) {
        src.onended = null;
        try {
          src.stop();
        } catch {
          /* ignore */
        }
        try {
          src.disconnect();
        } catch {
          /* ignore */
        }
      }
      sourceRef.current = null;
      playingRef.current = false;
    };
  }, [audioUri]);

  // 自动播放：音频就绪后立即尝试（此时 context 早已在发送手势中解锁）
  useEffect(() => {
    if (!autoPlay || hasAutoPlayedRef.current) return;
    hasAutoPlayedRef.current = true;

    let cancelled = false;
    void play().then((ok) => {
      if (cancelled) return;
      if (!ok) setShowPlayHint(true);
      onAutoPlayDone?.();
    });
    return () => {
      cancelled = true;
    };
  }, [autoPlay, onAutoPlayDone, play]);

  const togglePlay = async () => {
    if (isLoading) return;
    const ctx = getAudioContext();

    if (playingRef.current) {
      // 暂停：先记录当前偏移，再停 source
      if (ctx && bufferRef.current) {
        offsetRef.current += ctx.currentTime - startedAtRef.current;
        if (offsetRef.current >= bufferRef.current.duration) {
          offsetRef.current = 0;
        }
      }
      stopSource(true);
      setIsPlaying(false);
      setShowPlayHint(false);
    } else {
      // 手动点击是真实手势，解锁后播放；失败则提示
      const ok = await play();
      if (!ok) setShowPlayHint(true);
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
