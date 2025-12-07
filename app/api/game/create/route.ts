import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/firebase';
import { createGame } from '@/lib/redis';
import { Game } from '@/types';
import { v4 as uuidv4 } from 'uuid';

export async function POST(request: NextRequest) {
  try {
    // In a real implementation, you'd verify the Firebase token here
    // For MVP, we'll assume the user is authenticated
    const body = await request.json();
    const { userId, scenePrompt } = body;

    if (!userId || !scenePrompt) {
      return NextResponse.json(
        { error: 'Missing userId or scenePrompt' },
        { status: 400 }
      );
    }

    const gameId = uuidv4();
    const game: Game = {
      id: gameId,
      hostId: userId,
      scenePrompt,
      status: 'waiting',
      createdAt: Date.now(),
    };

    await createGame(game);

    return NextResponse.json({ gameId, game });
  } catch (error: any) {
    console.error('Error creating game:', error);
    return NextResponse.json(
      { error: 'Failed to create game', message: error.message },
      { status: 500 }
    );
  }
}
