import { NextRequest, NextResponse } from 'next/server';
import { getTranscription, getGameState, getGame, appendTranscription, clearTranscription, setVoting } from '@/lib/redis';
import { detectActions } from '@/lib/azure-openai';

export async function POST(
  request: NextRequest,
  { params }: { params: { gameId: string } }
) {
  try {
    const { gameId } = params;
    const body = await request.json();
    const { transcription } = body;

    if (!transcription || typeof transcription !== 'string') {
      return NextResponse.json(
        { error: 'Missing or invalid transcription' },
        { status: 400 }
      );
    }

    // Append to existing transcription
    await appendTranscription(gameId, transcription);

    const fullTranscription = await getTranscription(gameId);
    const gameState = await getGameState(gameId);
    const game = await getGame(gameId);

    if (!gameState || !game) {
      return NextResponse.json(
        { error: 'Game not found' },
        { status: 404 }
      );
    }

    // Detect actions from transcription
    const actions = await detectActions(fullTranscription, gameState, game.scenePrompt);

    // If actions found, clear transcription for next round and set up voting
    if (actions.length > 0) {
      await clearTranscription(gameId);
      
      // Set up voting state in Redis
      await setVoting(gameId, actions.map((action, index) => ({
        id: action.id,
        description: action.description,
      })));
      
      // Broadcast actions to all players via WebSocket
      // Note: In production, call the WebSocket server's broadcast endpoint
      // For MVP, clients will receive updates via polling or direct WebSocket connection
    }

    return NextResponse.json({ actions });
  } catch (error: any) {
    console.error('Error processing actions:', error);
    return NextResponse.json(
      { error: 'Failed to process actions', message: error.message },
      { status: 500 }
    );
  }
}
