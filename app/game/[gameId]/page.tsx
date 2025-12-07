'use client';

import { useEffect, useState, useRef } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useAuth } from '@/app/providers/AuthProvider';
import { VoiceCall } from '@/components/VoiceCall';
import { ActionVoting } from '@/components/ActionVoting';
import { GameStatus } from '@/components/GameStatus';
import { NarratorAudio } from '@/components/NarratorAudio';
import { GameWebSocket } from '@/lib/websocket';
import { Game, GameState, Action } from '@/types';

export default function GameRoomPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const params = useParams();
  const gameId = params.gameId as string;

  const [game, setGame] = useState<Game | null>(null);
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [availableActions, setAvailableActions] = useState<Action[]>([]);
  const [voteCounts, setVoteCounts] = useState<Record<string, number>>({});
  const [narratorAudio, setNarratorAudio] = useState<string | null>(null);
  const [isListening, setIsListening] = useState(false);

  const wsRef = useRef<GameWebSocket | null>(null);
  const recognitionRef = useRef<any>(null);
  const transcriptionBufferRef = useRef<string[]>([]);
  const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (authLoading || !user) {
      if (!authLoading && !user) {
        router.push('/login');
      }
      return;
    }

    // Load game data
    const loadGame = async () => {
      try {
        const response = await fetch(`/api/game/${gameId}/join`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId: user.uid }),
        });

        if (!response.ok) {
          throw new Error('Failed to join game');
        }

        const data = await response.json();
        setGame(data.game);

        // Load game state
        const stateResponse = await fetch(`/api/game/${gameId}`);
        if (stateResponse.ok) {
          const stateData = await stateResponse.json();
          setGameState(stateData.gameState);
        }
      } catch (error) {
        console.error('Error loading game:', error);
        router.push('/lobby');
      }
    };

    loadGame();

    // Setup WebSocket
    const ws = new GameWebSocket();
    ws.connect(gameId, user.uid);
    wsRef.current = ws;

    ws.on('game_update', (data) => {
      if (data.gameState) setGameState(data.gameState);
      if (data.game) setGame(data.game);
    });

    ws.on('actions_available', (data) => {
      setAvailableActions(data.actions);
      setVoteCounts({});
    });

    ws.on('vote_update', (data) => {
      setVoteCounts(data.voteCounts || {});
      if (data.winningAction) {
        handleActionComplete(data.winningAction);
      }
    });

    ws.on('story_update', async (data) => {
      setGameState(data.gameState);
      // Generate narrator audio
      if (data.story) {
        try {
          const audioResponse = await fetch(`/api/game/${gameId}/narrator`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text: data.story }),
          });
          const audioData = await audioResponse.json();
          setNarratorAudio(audioData.audioUrl);
        } catch (error) {
          console.error('Error generating narrator audio:', error);
        }
      }
    });

    // Setup Speech Recognition
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      recognition.onresult = (event: any) => {
        let interimTranscript = '';
        let finalTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcript = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalTranscript += transcript + ' ';
          } else {
            interimTranscript += transcript;
          }
        }

        if (finalTranscript) {
          transcriptionBufferRef.current.push(finalTranscript.trim());
        }
      };

      recognition.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
      };

      recognitionRef.current = recognition;
    }

    // Setup polling for vote updates (fallback if WebSocket fails)
    const pollVoteUpdates = async () => {
      if (availableActions.length > 0) {
        try {
          // Polling handled by WebSocket or direct state updates
          // This is a fallback mechanism
        } catch (error) {
          console.error('Error polling vote updates:', error);
        }
      }
    };

    pollingIntervalRef.current = setInterval(pollVoteUpdates, 2000);

    return () => {
      ws.disconnect();
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
      }
    };
  }, [gameId, user, authLoading, router, availableActions.length]);

  const startListening = () => {
    if (recognitionRef.current && !isListening) {
      recognitionRef.current.start();
      setIsListening(true);
    }
  };

  const stopListening = async () => {
    if (recognitionRef.current && isListening) {
      recognitionRef.current.stop();
      setIsListening(false);

      // Send accumulated transcription for action detection
      if (transcriptionBufferRef.current.length > 0) {
        const fullTranscription = transcriptionBufferRef.current.join(' ');
        transcriptionBufferRef.current = [];

        try {
          const response = await fetch(`/api/game/${gameId}/actions`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ transcription: fullTranscription }),
          });

          const data = await response.json();
          if (data.actions && data.actions.length > 0) {
            setAvailableActions(data.actions);
            // Notify other players via WebSocket
            wsRef.current?.send('actions_available', { actions: data.actions });
            
            // Set up voting in Redis (server-side will handle this via API)
            // The vote API route will handle setting up voting state
          }
        } catch (error) {
          console.error('Error processing transcription:', error);
        }
      }
    }
  };

  const handleActionComplete = async (action: Action) => {
    setAvailableActions([]);
    setVoteCounts({});

    // Generate story
    try {
      const response = await fetch(`/api/game/${gameId}/story`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: action.description }),
      });

      const data = await response.json();
      
      if (data.story) {
        const newGameState = {
          currentStory: data.fullStory,
          lastAction: action.description,
          turnNumber: (gameState?.turnNumber || 0) + 1,
        };

        setGameState((prev) => ({
          ...prev!,
          ...newGameState,
        }));

        // Notify other players via WebSocket
        wsRef.current?.send('story_update', {
          story: data.story,
          gameState: newGameState,
        });

        // Generate narrator audio
        try {
          const audioResponse = await fetch(`/api/game/${gameId}/narrator`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text: data.story }),
          });
          const audioData = await audioResponse.json();
          setNarratorAudio(audioData.audioUrl);
        } catch (audioError) {
          console.error('Error generating narrator audio:', audioError);
        }
      }
    } catch (error) {
      console.error('Error generating story:', error);
    }
  };

  if (authLoading || !user || !game) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-400">Loading game...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold">Game Room</h1>
          <button
            onClick={() => router.push('/lobby')}
            className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-md"
          >
            Leave Game
          </button>
        </div>

        <GameStatus game={game} gameState={gameState} />

        <VoiceCall
          gameId={gameId}
          userId={user.uid}
          onTranscription={() => {}}
        />

        <div className="bg-gray-800 rounded-lg p-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-medium">Speech Recognition</h3>
            <div className="flex gap-2">
              <button
                onClick={startListening}
                disabled={isListening}
                className={`px-4 py-2 rounded-md font-medium transition ${
                  isListening
                    ? 'bg-gray-600 cursor-not-allowed'
                    : 'bg-green-600 hover:bg-green-700'
                }`}
              >
                Start Listening
              </button>
              <button
                onClick={stopListening}
                disabled={!isListening}
                className={`px-4 py-2 rounded-md font-medium transition ${
                  !isListening
                    ? 'bg-gray-600 cursor-not-allowed'
                    : 'bg-red-600 hover:bg-red-700'
                }`}
              >
                Stop & Process
              </button>
            </div>
          </div>
          {isListening && (
            <div className="flex items-center gap-2 text-green-400">
              <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
              <span className="text-sm">Listening...</span>
            </div>
          )}
        </div>

        {availableActions.length > 0 && (
          <ActionVoting
            actions={availableActions}
            gameId={gameId}
            userId={user.uid}
            onVoteComplete={handleActionComplete}
            voteCounts={voteCounts}
          />
        )}

        <NarratorAudio
          audioUrl={narratorAudio}
          onEnded={() => setNarratorAudio(null)}
        />
      </div>
    </div>
  );
}
