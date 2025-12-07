import { NextRequest, NextResponse } from 'next/server';

// This endpoint can be called by the WebSocket server or other services
// to broadcast messages to game rooms
export async function POST(
  request: NextRequest,
  { params }: { params: { gameId: string } }
) {
  try {
    const { gameId } = params;
    const body = await request.json();
    
    // In a production setup, this would trigger WebSocket broadcasts
    // For MVP, this is a placeholder
    console.log(`Broadcast request for game ${gameId}:`, body);

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error broadcasting message:', error);
    return NextResponse.json(
      { error: 'Failed to broadcast', message: error.message },
      { status: 500 }
    );
  }
}
