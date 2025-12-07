import { kv } from '@vercel/redis';
import { Game, GameState, Player, Vote, Action } from '@/types';

const REDIS_PREFIX = 'game';

export async function createGame(game: Game): Promise<void> {
  await kv.set(`${REDIS_PREFIX}:${game.id}`, JSON.stringify(game));
  await kv.set(`${REDIS_PREFIX}:${game.id}:state`, JSON.stringify({
    currentStory: '',
    turnNumber: 0,
  } as GameState));
  await kv.sadd(`${REDIS_PREFIX}:${game.id}:players`, game.hostId);
  await kv.set(`${REDIS_PREFIX}:${game.id}:transcription`, '');
}

export async function getGame(gameId: string): Promise<Game | null> {
  const data = await kv.get(`${REDIS_PREFIX}:${gameId}`);
  return data ? JSON.parse(data as string) : null;
}

export async function updateGame(gameId: string, updates: Partial<Game>): Promise<void> {
  const game = await getGame(gameId);
  if (game) {
    await kv.set(`${REDIS_PREFIX}:${gameId}`, JSON.stringify({ ...game, ...updates }));
  }
}

export async function getGameState(gameId: string): Promise<GameState | null> {
  const data = await kv.get(`${REDIS_PREFIX}:${gameId}:state`);
  return data ? JSON.parse(data as string) : null;
}

export async function updateGameState(gameId: string, updates: Partial<GameState>): Promise<void> {
  const state = await getGameState(gameId);
  if (state) {
    await kv.set(`${REDIS_PREFIX}:${gameId}:state`, JSON.stringify({ ...state, ...updates }));
  }
}

export async function addPlayer(gameId: string, playerId: string): Promise<void> {
  await kv.sadd(`${REDIS_PREFIX}:${gameId}:players`, playerId);
}

export async function getPlayers(gameId: string): Promise<string[]> {
  const players = await kv.smembers(`${REDIS_PREFIX}:${gameId}:players`);
  return players || [];
}

export async function getTranscription(gameId: string): Promise<string> {
  const transcription = await kv.get(`${REDIS_PREFIX}:${gameId}:transcription`);
  return (transcription as string) || '';
}

export async function appendTranscription(gameId: string, text: string): Promise<void> {
  const current = await getTranscription(gameId);
  const updated = current ? `${current} ${text}` : text;
  await kv.set(`${REDIS_PREFIX}:${gameId}:transcription`, updated);
}

export async function clearTranscription(gameId: string): Promise<void> {
  await kv.set(`${REDIS_PREFIX}:${gameId}:transcription`, '');
}

export async function setVoting(gameId: string, actions: Action[]): Promise<void> {
  await kv.set(`${REDIS_PREFIX}:${gameId}:votes`, JSON.stringify({
    actions,
    votes: [] as Vote[],
    startTime: Date.now(),
  }));
}

export async function getVoting(gameId: string): Promise<{ actions: Action[]; votes: Vote[]; startTime: number } | null> {
  const data = await kv.get(`${REDIS_PREFIX}:${gameId}:votes`);
  return data ? JSON.parse(data as string) : null;
}

export async function addVote(gameId: string, vote: Vote): Promise<void> {
  const voting = await getVoting(gameId);
  if (voting) {
    const existingVoteIndex = voting.votes.findIndex(v => v.playerId === vote.playerId);
    if (existingVoteIndex >= 0) {
      voting.votes[existingVoteIndex] = vote;
    } else {
      voting.votes.push(vote);
    }
    await kv.set(`${REDIS_PREFIX}:${gameId}:votes`, JSON.stringify(voting));
  }
}

export async function clearVoting(gameId: string): Promise<void> {
  await kv.del(`${REDIS_PREFIX}:${gameId}:votes`);
}
