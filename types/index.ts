export interface Game {
  id: string;
  hostId: string;
  scenePrompt: string;
  status: 'waiting' | 'active' | 'finished';
  createdAt: number;
}

export interface GameState {
  currentStory: string;
  lastAction?: string;
  turnNumber: number;
}

export interface Action {
  id: string;
  description: string;
  votes?: number;
}

export interface Vote {
  actionId: string;
  playerId: string;
  timestamp: number;
}

export interface Player {
  id: string;
  name: string;
  isHost: boolean;
}

export interface WebSocketMessage {
  type: 'game_update' | 'vote_update' | 'story_update' | 'actions_available' | 'narrator_audio';
  payload: any;
  gameId: string;
}

export interface TranscriptionSegment {
  text: string;
  playerId?: string;
  timestamp: number;
}
