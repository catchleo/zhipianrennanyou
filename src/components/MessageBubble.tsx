'use client';

import React, { useState, useCallback } from 'react';
import { Message } from '@/types/chat';
import { VoicePlayer } from './VoicePlayer';
import { ImageViewer } from './ImageViewer';


interface MessageBubbleProps {
  message: Message;
  characterAvatar: string;
  onClearAutoPlay?: (messageId: string) => void;
}

export const MessageBubble: React.FC<MessageBubbleProps> = ({
  message,
  characterAvatar,
  onClearAutoPlay,
}) => {
  const [isImageViewerOpen, setIsImageViewerOpen] = useState(false);
  const isUser = message.role === 'user';

  // 自动播放完成后的回调：清除 shouldAutoPlay 标记
  const handleAutoPlayDone = useCallback(() => {
    if (onClearAutoPlay) onClearAutoPlay(message.id);
  }, [message.id, onClearAutoPlay]);

  return (
    <>
      <div className={`flex ${isUser ? 'justify-end' : 'justify-start'} px-4 py-2`}>
        {isUser ? (
          // 用户消息 - 右侧
          <div className="flex items-end gap-2 max-w-[75%]">
            <div className="bg-[#95EC69] text-gray-800 rounded-2xl rounded-br-sm px-4 py-2 shadow-sm">
              <p className="whitespace-pre-wrap break-words">{message.content}</p>
            </div>
            <div className="w-9 h-9 rounded-full bg-blue-500 flex items-center justify-center text-white text-sm font-medium shrink-0">
              我
            </div>
          </div>
        ) : (
          // 角色消息 - 左侧
          <div className="flex items-end gap-2 max-w-[75%]">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-pink-200 to-rose-300 flex items-center justify-center text-xl shrink-0">
              {characterAvatar}
            </div>
            <div className="flex flex-col gap-1">
              {/* 文字/语音消息（有图片时不单独显示文字） */}
              {(message.type === 'text' || message.type === 'voice') && !message.imageUri && (
                <div className="bg-white rounded-2xl rounded-bl-sm px-4 py-2 shadow-sm">
                  <p className="whitespace-pre-wrap break-words">{message.content}</p>
                  {message.audioUri && (
                    <div className="mt-2 -mx-2">
                      <VoicePlayer
                        audioUri={message.audioUri}
                        autoPlay={message.shouldAutoPlay}
                        onAutoPlayDone={handleAutoPlayDone}
                      />
                    </div>
                  )}
                </div>
              )}

              {/* 图片消息（包含文字描述和语音播放） */}
              {message.imageUri && (
                <div className="bg-white rounded-2xl rounded-bl-sm p-2 shadow-sm">
                  <div
                    className="relative overflow-hidden rounded-lg cursor-pointer hover:opacity-90 transition-opacity"
                    onClick={() => setIsImageViewerOpen(true)}
                  >
                    <img
                      src={message.imageUri}
                      alt="发送的图片"
                      className="max-w-[240px] rounded-lg object-cover"
                      loading="lazy"
                    />
                    {message.content && (
                      <p className="mt-2 pr-2 whitespace-pre-wrap break-words text-sm text-gray-700">
                        {message.content}
                      </p>
                    )}
                  </div>
                  {/* 有图片时仍然要渲染语音播放按钮 */}
                  {message.audioUri && (
                    <div className="mt-2 -mx-2 border-t border-gray-100 pt-2">
                      <VoicePlayer
                        audioUri={message.audioUri}
                        autoPlay={message.shouldAutoPlay}
                        onAutoPlayDone={handleAutoPlayDone}
                      />
                    </div>
                  )}
                </div>
              )}

              {/* 只有语音消息（无文字）时显示播放按钮 */}
              {!message.imageUri && message.type === 'voice' && !message.content && (
                <div className="bg-white rounded-2xl rounded-bl-sm px-3 py-2 shadow-sm">
                  <VoicePlayer
                    audioUri={message.audioUri!}
                    autoPlay={message.shouldAutoPlay}
                    onAutoPlayDone={handleAutoPlayDone}
                  />
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <ImageViewer
        imageUri={message.imageUri || ''}
        isOpen={isImageViewerOpen}
        onClose={() => setIsImageViewerOpen(false)}
      />
    </>
  );
};
