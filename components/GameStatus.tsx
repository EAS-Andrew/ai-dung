'use client';

import { GameState, Game } from '@/types';

interface GameStatusProps {
  game: Game;
  gameState: GameState | null;
}

export function GameStatus({ game, gameState }: GameStatusProps) {
  return (
    <div className="bg-gray-800 rounded-lg p-6">
      <h2 className="text-2xl font-bold mb-4">Story</h2>
      
      {gameState?.currentStory ? (
        <div className="space-y-4">
          <div className="prose prose-invert max-w-none">
            <p className="text-gray-300 whitespace-pre-wrap">
              {gameState.currentStory}
            </p>
          </div>
          {gameState.lastAction && (
            <div className="mt-4 pt-4 border-t border-gray-700">
              <p className="text-sm text-gray-400">
                <span className="font-medium">Last Action:</span> {gameState.lastAction}
              </p>
            </div>
          )}
          <div className="text-sm text-gray-500">
            Turn {gameState.turnNumber}
          </div>
        </div>
      ) : (
        <div className="text-gray-400">
          <p className="mb-2">Scene: {game.scenePrompt}</p>
          <p>The story is about to begin. Start talking to generate actions!</p>
        </div>
      )}
    </div>
  );
}
