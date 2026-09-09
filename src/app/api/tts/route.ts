import { NextRequest, NextResponse } from 'next/server';
import { createTtsAdapter } from '@/services/ttsAdapter';

export const runtime = 'nodejs';
// 火山 seed-audio-1.0 语音合成实测耗时 17~28 秒，
// Vercel serverless 函数超时需大于该值，否则线上 TTS 会被杀掉导致无语音
export const maxDuration = 60;

export async function POST(request: NextRequest) {
  try {
    const { text, speaker, uid } = await request.json();

    if (!text || !speaker || !uid) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    const adapter = createTtsAdapter();
    const result = await adapter.synthesize({ text, speaker, uid });

    // 兼容 Mock 模式（audioUri 为空）：返回 200 但带空 audioUri，
    // 前端 ChatContext 检测到空值会跳过语音按钮渲染，不影响聊天和图片
    return NextResponse.json({
      audioUri: result.audioUri || '',
      audioSize: result.audioSize || 0,
    });
  } catch (error) {
    console.error('TTS API error:', error);
    return NextResponse.json(
      { error: 'Failed to synthesize speech', audioUri: '' },
      { status: 500 }
    );
  }
}
