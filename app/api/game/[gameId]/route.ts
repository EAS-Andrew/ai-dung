import { NextRequest, NextResponse } from 'next/server';
import { getGame, getGameState } from '@/lib/redis';

export async function GET(
  request: NextRequest,
  { params }: { params: { gameId: string } }
) {
  try {
    const { gameId } = params;
    const game = await getGame(gameId);
    const gameState = await getGameState(gameId);

    if (!game) {
      return NextResponse.json(
        { error: 'Game not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ game, gameState });
  } catch (error: any) {
    console.error('Error fetching game:', error);
    return NextResponse.json(
      { error: 'Failed to fetch game', message: error.message },
      { status: 500 }
    );
  }
}
