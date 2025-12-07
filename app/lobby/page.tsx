'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/app/providers/AuthProvider';

export default function LobbyPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [scenePrompt, setScenePrompt] = useState('');
  const [gameIdInput, setGameIdInput] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [isJoining, setIsJoining] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
  }, [user, loading, router]);

  const handleCreateGame = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scenePrompt.trim()) {
      setError('Please enter a scene prompt');
      return;
    }

    setIsCreating(true);
    setError('');

    try {
      const response = await fetch('/api/game/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user?.uid,
          scenePrompt: scenePrompt.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to create game');
      }

      router.push(`/game/${data.gameId}`);
    } catch (err: any) {
      setError(err.message || 'Failed to create game');
    } finally {
      setIsCreating(false);
    }
  };

  const handleJoinGame = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gameIdInput.trim()) {
      setError('Please enter a game ID');
      return;
    }

    setIsJoining(true);
    setError('');

    try {
      const response = await fetch(`/api/game/${gameIdInput.trim()}/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user?.uid,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to join game');
      }

      router.push(`/game/${gameIdInput.trim()}`);
    } catch (err: any) {
      setError(err.message || 'Failed to join game');
    } finally {
      setIsJoining(false);
    }
  };

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-400">Loading...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white p-8">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">AI Dungeon Game</h1>
          <p className="text-gray-400">Welcome, {user.email}</p>
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          {/* Host Game */}
          <div className="bg-gray-800 rounded-lg p-6">
            <h2 className="text-2xl font-bold mb-4">Host Game</h2>
            <form onSubmit={handleCreateGame} className="space-y-4">
              <div>
                <label htmlFor="scenePrompt" className="block text-sm font-medium mb-2">
                  Scene Prompt
                </label>
                <textarea
                  id="scenePrompt"
                  value={scenePrompt}
                  onChange={(e) => setScenePrompt(e.target.value)}
                  placeholder="Describe the starting scene for your story game..."
                  required
                  rows={6}
                  className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                />
              </div>
              <button
                type="submit"
                disabled={isCreating}
                className="w-full py-2 px-4 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 disabled:cursor-not-allowed rounded-md font-medium transition"
              >
                {isCreating ? 'Creating...' : 'Create Game'}
              </button>
            </form>
          </div>

          {/* Join Game */}
          <div className="bg-gray-800 rounded-lg p-6">
            <h2 className="text-2xl font-bold mb-4">Join Game</h2>
            <form onSubmit={handleJoinGame} className="space-y-4">
              <div>
                <label htmlFor="gameId" className="block text-sm font-medium mb-2">
                  Game ID
                </label>
                <input
                  id="gameId"
                  type="text"
                  value={gameIdInput}
                  onChange={(e) => setGameIdInput(e.target.value)}
                  placeholder="Enter game ID"
                  required
                  className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <button
                type="submit"
                disabled={isJoining}
                className="w-full py-2 px-4 bg-green-600 hover:bg-green-700 disabled:bg-gray-600 disabled:cursor-not-allowed rounded-md font-medium transition"
              >
                {isJoining ? 'Joining...' : 'Join Game'}
              </button>
            </form>
          </div>
        </div>

        {error && (
          <div className="mt-6 p-4 bg-red-900 border border-red-700 rounded-md">
            {error}
          </div>
        )}
      </div>
    </div>
  );
}
