import { NextRequest, NextResponse } from 'next/server';
import { generateNarratorAudio } from '@/lib/elevenlabs';

export async function POST(
  request: NextRequest,
  { params }: { params: { gameId: string } }
) {
  try {
    const body = await request.json();
    const { text } = body;

    if (!text) {
      return NextResponse.json(
        { error: 'Missing text' },
        { status: 400 }
      );
    }

    const audioDataUrl = await generateNarratorAudio(text);

    return NextResponse.json({ audioUrl: audioDataUrl });
  } catch (error: any) {
    console.error('Error generating narrator audio:', error);
    return NextResponse.json(
      { error: 'Failed to generate narrator audio', message: error.message },
      { status: 500 }
    );
  }
}
