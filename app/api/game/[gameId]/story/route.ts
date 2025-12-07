import { NextRequest, NextResponse } from 'next/server';
import { getGameState, getGame, updateGameState } from '@/lib/redis';
import { generateStory } from '@/lib/azure-openai';

export async function POST(
  request: NextRequest,
  { params }: { params: { gameId: string } }
) {
  try {
    const { gameId } = params;
    const body = await request.json();
    const { action } = body;

    if (!action) {
      return NextResponse.json(
        { error: 'Missing action' },
        { status: 400 }
      );
    }

    const gameState = await getGameState(gameId);
    const game = await getGame(gameId);

    if (!gameState || !game) {
      return NextResponse.json(
        { error: 'Game not found' },
        { status: 404 }
      );
    }

    // Generate story continuation
    const storyContinuation = await generateStory(action, gameState, game.scenePrompt);

    // Update game state
    const updatedStory = gameState.currentStory
      ? `${gameState.currentStory}\n\n${storyContinuation}`
      : storyContinuation;

    const newGameState = {
      currentStory: updatedStory,
      lastAction: action,
      turnNumber: gameState.turnNumber + 1,
    };

    await updateGameState(gameId, newGameState);

    // Broadcast story update
    // Note: WebSocket broadcasting handled by separate server

    return NextResponse.json({
      story: storyContinuation,
      fullStory: updatedStory,
    });
  } catch (error: any) {
    console.error('Error generating story:', error);
    return NextResponse.json(
      { error: 'Failed to generate story', message: error.message },
      { status: 500 }
    );
  }
}
