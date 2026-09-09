import { NextRequest, NextResponse } from 'next/server';
import { createChatAdapter } from '@/services/chatAdapter';

export const runtime = 'nodejs';
// 豆包 Seed 2.0 Pro 对话实测 9~14 秒，留足余量避免 Vercel 上超时
export const maxDuration = 60;

export async function POST(request: NextRequest) {
  try {
    const { systemPrompt, messages } = await request.json();

    if (!systemPrompt || !messages) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    const adapter = createChatAdapter();
    const response = await adapter.chat({
      systemPrompt,
      messages: messages.map((msg: { role: string; content: string }) => ({
        role: msg.role as 'user' | 'assistant',
        content: msg.content,
      })),
    });

    return NextResponse.json({ reply: response.reply });
  } catch (error) {
    console.error('Chat API error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Failed to get response';
    return NextResponse.json(
      { error: errorMessage, reply: '抱歉，我现在有点不太舒服，等一下再找我聊聊吧～' },
      { status: 500 }
    );
  }
}