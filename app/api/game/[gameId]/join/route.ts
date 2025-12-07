import { NextRequest, NextResponse } from 'next/server';
import { getGame, addPlayer } from '@/lib/redis';

export async function POST(
  request: NextRequest,
  { params }: { params: { gameId: string } }
) {
  try {
    const { gameId } = params;
    const body = await request.json();
    const { userId } = body;

    if (!userId) {
      return NextResponse.json(
        { error: 'Missing userId' },
        { status: 400 }
      );
    }

    const game = await getGame(gameId);
    if (!game) {
      return NextResponse.json(
        { error: 'Game not found' },
        { status: 404 }
      );
    }

    if (game.status !== 'waiting') {
      return NextResponse.json(
        { error: 'Game is not accepting new players' },
        { status: 400 }
      );
    }

    await addPlayer(gameId, userId);

    return NextResponse.json({ success: true, game });
  } catch (error: any) {
    console.error('Error joining game:', error);
    return NextResponse.json(
      { error: 'Failed to join game', message: error.message },
      { status: 500 }
    );
  }
}
