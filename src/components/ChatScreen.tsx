'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useChat } from '@/context/ChatContext';
import { MessageBubble } from './MessageBubble';
import { TypingIndicator } from './TypingIndicator';
import { Send, ArrowLeft, Loader2 } from 'lucide-react';

const characterAvatars: Record<string, string> = {
  'warm-boy': '👦',
  'cool-guy': '😎',
  'sunshine': '☀️',
  'artsy': '🎸',
};

export const ChatScreen: React.FC = () => {
  const { chatState, sendMessage, resetChat, updateMessage } = useChat();
  const [inputValue, setInputValue] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const character = chatState.character;
  const characterAvatar = character ? characterAvatars[character.id] : '👤';

  // 自动滚动到底部
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatState.messages, chatState.isTyping]);

  // 清除自动播放标记（播放完成后调用，避免重复自动播放）
  const handleClearAutoPlay = (messageId: string) => {
    updateMessage(messageId, { shouldAutoPlay: false });
  };

  // 处理发送
  const handleSend = () => {
    if (!inputValue.trim() || chatState.isTyping) return;
    sendMessage(inputValue);
    setInputValue('');
    inputRef.current?.focus();
  };

  // 处理回车发送
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // 处理返回
  const handleBack = () => {
    resetChat();
  };

  if (!character) {
    return null;
  }

  return (
    <div className="flex flex-col h-screen bg-[#EDEDED]">
      {/* 顶部导航 */}
      <div className="bg-white border-b border-gray-200 px-4 py-3 flex items-center gap-3 sticky top-0 z-10">
        <button
          onClick={handleBack}
          className="p-2 hover:bg-gray-100 rounded-full transition-colors"
        >
          <ArrowLeft className="w-5 h-5 text-gray-600" />
        </button>
        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-pink-200 to-rose-300 flex items-center justify-center text-xl">
          {characterAvatar}
        </div>
        <div className="flex-1">
          <h2 className="font-semibold text-gray-800">{character.name}</h2>
          <p className="text-xs text-green-500">在线</p>
        </div>
        {chatState.isGeneratingImage && (
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>生成图片中...</span>
          </div>
        )}
      </div>

      {/* 消息区域 */}
      <div className="flex-1 overflow-y-auto py-4">
        {/* 欢迎消息 */}
        {chatState.messages.length === 0 && (
          <div className="text-center py-8 px-4">
            <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-gradient-to-br from-pink-200 to-rose-300 flex items-center justify-center text-4xl">
              {characterAvatar}
            </div>
            <h3 className="text-lg font-semibold text-gray-800 mb-2">
              {character.name}
            </h3>
            <p className="text-sm text-gray-500 mb-4">{character.tagline}</p>
            <p className="text-xs text-gray-400">
              开始你们的对话吧～
            </p>
          </div>
        )}

        {/* 消息列表 */}
        {chatState.messages.map((message) => (
          <MessageBubble
            key={message.id}
            message={message}
            characterAvatar={characterAvatar}
            onClearAutoPlay={handleClearAutoPlay}
          />
        ))}

        {/* 正在输入指示器 */}
        {chatState.isTyping && (
          <TypingIndicator name={character.name} />
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* 输入区域 */}
      <div className="bg-[#F7F7F7] border-t border-gray-200 px-4 py-3 sticky bottom-0">
        <div className="max-w-2xl mx-auto flex items-end gap-3">
          <textarea
            ref={inputRef}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="输入消息..."
            className="flex-1 resize-none rounded-2xl px-4 py-3 bg-white border border-gray-200 focus:outline-none focus:border-pink-300 focus:ring-1 focus:ring-pink-200 text-gray-800 placeholder-gray-400 max-h-32"
            rows={1}
            disabled={chatState.isTyping}
          />
          <button
            onClick={handleSend}
            disabled={!inputValue.trim() || chatState.isTyping}
            className="p-3 rounded-full bg-pink-500 text-white hover:bg-pink-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shrink-0"
          >
            <Send className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
};
