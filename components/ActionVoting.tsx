'use client';

import { useState, useEffect } from 'react';
import { Action } from '@/types';

interface ActionVotingProps {
  actions: Action[];
  gameId: string;
  userId: string;
  onVoteComplete: (winningAction: Action) => void;
  voteCounts?: Record<string, number>;
}

export function ActionVoting({
  actions,
  gameId,
  userId,
  onVoteComplete,
  voteCounts: externalVoteCounts = {},
}: ActionVotingProps) {
  const [selectedAction, setSelectedAction] = useState<string | null>(null);
  const [hasVoted, setHasVoted] = useState(false);
  const [voteCounts, setVoteCounts] = useState<Record<string, number>>(externalVoteCounts);

  useEffect(() => {
    setVoteCounts(externalVoteCounts);
  }, [externalVoteCounts]);

  useEffect(() => {
    setSelectedAction(null);
    setHasVoted(false);
  }, [actions]);

  const handleVote = async (actionId: string) => {
    if (hasVoted) return;

    try {
      const response = await fetch(`/api/game/${gameId}/vote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          actionId,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to submit vote');
      }

      setSelectedAction(actionId);
      setHasVoted(true);

      // Update vote counts from response
      if (data.voteCounts) {
        setVoteCounts(data.voteCounts);
      }

      if (data.allVoted && data.winningAction) {
        // Small delay to show final vote counts
        setTimeout(() => {
          onVoteComplete(data.winningAction);
        }, 500);
      }
    } catch (error) {
      console.error('Error voting:', error);
    }
  };

  if (actions.length === 0) {
    return null;
  }

  return (
    <div className="bg-gray-800 rounded-lg p-6 border-2 border-blue-500">
      <h3 className="text-xl font-bold mb-4">Choose an Action</h3>
      <div className="space-y-3">
        {actions.map((action) => {
          const votes = voteCounts[action.id] || 0;
          const isSelected = selectedAction === action.id;
          
          return (
            <button
              key={action.id}
              onClick={() => handleVote(action.id)}
              disabled={hasVoted && !isSelected}
              className={`w-full text-left p-4 rounded-md transition ${
                isSelected
                  ? 'bg-blue-600 border-2 border-blue-400'
                  : hasVoted
                  ? 'bg-gray-700 opacity-50 cursor-not-allowed'
                  : 'bg-gray-700 hover:bg-gray-600 border-2 border-transparent'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-medium">{action.description}</span>
                {votes > 0 && (
                  <span className="text-sm text-gray-300">
                    {votes} vote{votes !== 1 ? 's' : ''}
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
      {hasVoted && (
        <p className="mt-4 text-sm text-gray-400 text-center">
          Waiting for other players to vote...
        </p>
      )}
    </div>
  );
}
