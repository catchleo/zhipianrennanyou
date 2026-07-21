import { NextRequest, NextResponse } from 'next/server';
import { createImageAdapter } from '@/services/imageAdapter';

export const runtime = 'nodejs';
export const maxDuration = 60;

export async function POST(request: NextRequest) {
  try {
    const { prompt, uid } = await request.json();

    if (!prompt || !uid) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    const adapter = createImageAdapter();
    const response = await adapter.generate({ prompt, uid });

    return NextResponse.json({ imageUri: response.imageUri });
  } catch (error) {
    console.error('Image API error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Failed to generate image';
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}