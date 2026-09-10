'use client';

import React, { createContext, useContext, useState, useRef, useCallback, useEffect } from 'react';
import { Character, Message, ChatState, ChatContextType } from '@/types/chat';
import { parseReply, enhanceImagePrompt } from '@/utils/parseReply';
import { cleanTextForSpeech } from '@/utils/cleanText';
import { bindAudioUnlock, unlockAudio } from '@/utils/audioUnlock';

const initialChatState: ChatState = {
  character: null,
  messages: [],
  isTyping: false,
  isGeneratingImage: false,
};

const ChatContext = createContext<ChatContextType | undefined>(undefined);

export const ChatProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [chatState, setChatState] = useState<ChatState>(initialChatState);
  const isGeneratingRef = useRef(false);

  // 挂载时绑定全局手势监听：用户首次点击/按键即解锁浏览器音频播放，
  // 保证几十秒后 TTS 返回时自动播放不被 Autoplay Policy 拦截
  useEffect(() => bindAudioUnlock(), []);

  // 生成唯一ID
  const generateId = (prefix: string) => `${prefix}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

  // 选择角色
  const selectCharacter = useCallback((character: Character) => {
    setChatState({
      character,
      messages: [],
      isTyping: false,
      isGeneratingImage: false,
    });
  }, []);

  // 重置聊天
  const resetChat = useCallback(() => {
    setChatState(initialChatState);
    isGeneratingRef.current = false;
  }, []);

  // 添加消息
  const addMessage = useCallback((message: Message) => {
    setChatState(prev => ({
      ...prev,
      messages: [...prev.messages, message],
    }));
  }, []);

  // 更新消息
  const updateMessage = useCallback((messageId: string, updates: Partial<Message>) => {
    setChatState(prev => ({
      ...prev,
      messages: prev.messages.map(msg =>
        msg.id === messageId ? { ...msg, ...updates } : msg
      ),
    }));
  }, []);

  // 发送消息
  const sendMessage = useCallback(async (content: string) => {
    if (!chatState.character || isGeneratingRef.current) return;
    if (!content.trim()) return;

    // 处于点击发送的用户手势链路内，确保 AudioContext 已解锁
    unlockAudio();
    isGeneratingRef.current = true;

    // 1. 添加用户消息
    const userMessage: Message = {
      id: generateId('user'),
      role: 'user',
      type: 'text',
      content: content.trim(),
      timestamp: Date.now(),
    };

    setChatState(prev => ({
      ...prev,
      messages: [...prev.messages, userMessage],
      isTyping: true,
    }));

    try {
      // 2. 准备对话历史
      const chatHistory = chatState.messages.map(msg => ({
        role: msg.role === 'character' ? 'assistant' : 'user',
        content: msg.content,
      }));
      chatHistory.push({ role: 'user', content: content.trim() });

      // 3. 调用LLM对话
      const chatResponse = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          characterId: chatState.character.id,
          systemPrompt: chatState.character.systemPrompt,
          messages: chatHistory,
        }),
      });

      if (!chatResponse.ok) {
        throw new Error('Chat API failed');
      }

      const { reply } = await chatResponse.json();

      // 4. 解析回复
      const { text, imagePrompt } = parseReply(reply);

      // 5. 创建角色消息
      const characterMessage: Message = {
        id: generateId('char'),
        role: 'character',
        type: 'text',
        content: text,
        timestamp: Date.now(),
      };

      // 添加角色消息
      setChatState(prev => ({
        ...prev,
        messages: [...prev.messages, characterMessage],
        isTyping: false,
      }));

      // 6. 并行处理语音和图片
      const uid = generateId('uid');

      // 生成语音
      const cleanedText = cleanTextForSpeech(text);
      if (cleanedText) {
        try {
          const ttsResponse = await fetch('/api/tts', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              text: cleanedText,
              speaker: chatState.character.speaker,
              uid,
            }),
          });

          if (ttsResponse.ok) {
            const { audioUri } = await ttsResponse.json();
            // 只有拿到真实的 audioUri 才更新为语音消息，避免 Mock 模式下显示无效的播放按钮
            if (audioUri) {
              // 设置 shouldAutoPlay 让 VoicePlayer 自动播放
              updateMessage(characterMessage.id, { audioUri, type: 'voice', shouldAutoPlay: true });
            }
          }
        } catch (err) {
          console.error('TTS failed:', err);
        }
      }

      // 生成图片
      if (imagePrompt) {
        setChatState(prev => ({ ...prev, isGeneratingImage: true }));

        const enhancedPrompt = enhanceImagePrompt(imagePrompt, chatState.character.appearance);

        try {
          const imageResponse = await fetch('/api/image', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              prompt: enhancedPrompt,
              uid,
            }),
          });

          if (imageResponse.ok) {
            const { imageUri } = await imageResponse.json();
            updateMessage(characterMessage.id, { imageUri, imagePrompt });
          }
        } catch (err) {
          console.error('Image generation failed:', err);
        } finally {
          setChatState(prev => ({ ...prev, isGeneratingImage: false }));
        }
      }
    } catch (error) {
      console.error('Send message error:', error);
      setChatState(prev => ({
        ...prev,
        isTyping: false,
        messages: [...prev.messages, {
          id: generateId('error'),
          role: 'character',
          type: 'text',
          content: '网络不太好，等一下再试试～',
          timestamp: Date.now(),
        }],
      }));
    } finally {
      isGeneratingRef.current = false;
    }
  }, [chatState.character, chatState.messages, updateMessage]);

  return (
    <ChatContext.Provider value={{
      chatState,
      selectCharacter,
      sendMessage,
      resetChat,
      addMessage,
      updateMessage,
    }}>
      {children}
    </ChatContext.Provider>
  );
};

export const useChat = (): ChatContextType => {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error('useChat must be used within a ChatProvider');
  }
  return context;
};
