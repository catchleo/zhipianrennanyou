'use client';

import { useChat } from '@/context/ChatContext';
import { TeamSectionBlock } from '@/components/TeamSectionBlock';
import { ChatScreen } from '@/components/ChatScreen';

export default function Home() {
  const { chatState } = useChat();

  return chatState.character ? <ChatScreen /> : <TeamSectionBlock />;
}
