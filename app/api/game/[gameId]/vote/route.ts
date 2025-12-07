import { NextRequest, NextResponse } from 'next/server';
import { addVote, getVoting, getPlayers, clearVoting } from '@/lib/redis';

export async function POST(
  request: NextRequest,
  { params }: { params: { gameId: string } }
) {
  try {
    const { gameId } = params;
    const body = await request.json();
    const { userId, actionId } = body;

    if (!userId || !actionId) {
      return NextResponse.json(
        { error: 'Missing userId or actionId' },
        { status: 400 }
      );
    }

    await addVote(gameId, {
      actionId,
      playerId: userId,
      timestamp: Date.now(),
    });

    const voting = await getVoting(gameId);
    const players = await getPlayers(gameId);

    if (!voting) {
      return NextResponse.json(
        { error: 'No active voting session' },
        { status: 400 }
      );
    }

    // Check if all players have voted
    const allVoted = players.every(playerId =>
      voting.votes.some(vote => vote.playerId === playerId)
    );

    if (allVoted) {
      // Count votes
      const voteCounts: Record<string, number> = {};
      voting.votes.forEach(vote => {
        voteCounts[vote.actionId] = (voteCounts[vote.actionId] || 0) + 1;
      });

      // Find winning action
      const winningActionId = Object.entries(voteCounts).reduce((a, b) =>
        voteCounts[a[0]] > voteCounts[b[0]] ? a : b
      )[0];

      const winningAction = voting.actions.find(a => a.id === winningActionId);

      await clearVoting(gameId);

      // Broadcast winning action
      // Note: WebSocket broadcasting handled by separate server

      return NextResponse.json({
        success: true,
        allVoted: true,
        winningAction,
        voteCounts,
      });
    }

    const currentVoteCounts = voting.votes.reduce((acc, vote) => {
      acc[vote.actionId] = (acc[vote.actionId] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    // Broadcast vote update
    // Note: WebSocket broadcasting handled by separate server

    return NextResponse.json({
      success: true,
      allVoted: false,
      voteCounts: currentVoteCounts,
    });
  } catch (error: any) {
    console.error('Error submitting vote:', error);
    return NextResponse.json(
      { error: 'Failed to submit vote', message: error.message },
      { status: 500 }
    );
  }
}
