import { WebSocketServer, WebSocket } from 'ws';
import { IncomingMessage } from 'http';
import { URL } from 'url';

export interface WebSocketMessage {
  type: 'game_update' | 'vote_update' | 'story_update' | 'actions_available' | 'narrator_audio';
  payload: any;
  gameId: string;
}

const PORT = process.env.WS_PORT ? parseInt(process.env.WS_PORT) : 3001;

const wss = new WebSocketServer({ port: PORT });

interface GameConnection {
  gameId: string;
  userId: string;
  ws: WebSocket;
}

const gameConnections = new Map<string, Map<string, WebSocket>>();

wss.on('connection', (ws: WebSocket, request: IncomingMessage) => {
  const url = new URL(request.url || '', `http://${request.headers.host}`);
  const gameId = url.searchParams.get('gameId');
  const userId = url.searchParams.get('userId');

  if (!gameId || !userId) {
    ws.close(1008, 'Missing gameId or userId');
    return;
  }

  // Store connection
  if (!gameConnections.has(gameId)) {
    gameConnections.set(gameId, new Map());
  }
  gameConnections.get(gameId)!.set(userId, ws);

  console.log(`User ${userId} connected to game ${gameId}`);

  // Broadcast to other players in the game
  ws.on('message', (message: Buffer) => {
    try {
      const data: WebSocketMessage = JSON.parse(message.toString());
      
      // Broadcast to all other players in the game
      const players = gameConnections.get(gameId);
      if (players) {
        players.forEach((playerWs, playerId) => {
          if (playerId !== userId && playerWs.readyState === WebSocket.OPEN) {
            playerWs.send(JSON.stringify({
              ...data,
              gameId,
            }));
          }
        });
      }
    } catch (error) {
      console.error('Error processing WebSocket message:', error);
    }
  });

  ws.on('close', () => {
    const players = gameConnections.get(gameId);
    if (players) {
      players.delete(userId);
      if (players.size === 0) {
        gameConnections.delete(gameId);
      }
    }
    console.log(`User ${userId} disconnected from game ${gameId}`);
  });

  ws.on('error', (error) => {
    console.error(`WebSocket error for user ${userId}:`, error);
  });
});

export function broadcastToGame(gameId: string, message: WebSocketMessage) {
  const players = gameConnections.get(gameId);
  if (players) {
    players.forEach((ws) => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({
          ...message,
          gameId,
        }));
      }
    });
  }
}

console.log(`WebSocket server running on port ${PORT}`);

export default wss;
