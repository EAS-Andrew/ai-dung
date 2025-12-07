'use client';

import { useEffect, useRef, useState } from 'react';

interface VoiceCallProps {
  gameId: string;
  userId: string;
  onTranscription: (text: string) => void;
}

export function VoiceCall({ gameId, userId, onTranscription }: VoiceCallProps) {
  const [isConnected, setIsConnected] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const localStreamRef = useRef<MediaStream | null>(null);
  const peersRef = useRef<Map<string, RTCPeerConnection>>(new Map());

  useEffect(() => {
    const setupVoiceCall = async () => {
      try {
        // Get user media
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: false,
        });
        
        localStreamRef.current = stream;
        setIsConnected(true);

        // In a real implementation, you'd use a signaling server to exchange SDP offers/answers
        // For MVP, this is a simplified version
      } catch (error) {
        console.error('Error accessing microphone:', error);
      }
    };

    setupVoiceCall();

    return () => {
      // Cleanup
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach(track => track.stop());
      }
      peersRef.current.forEach(peer => peer.close());
    };
  }, [gameId, userId]);

  const toggleMute = () => {
    if (localStreamRef.current) {
      localStreamRef.current.getAudioTracks().forEach(track => {
        track.enabled = isMuted;
      });
      setIsMuted(!isMuted);
    }
  };

  return (
    <div className="bg-gray-800 rounded-lg p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className={`w-3 h-3 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`} />
          <span className="text-sm font-medium">
            {isConnected ? 'Connected' : 'Disconnected'}
          </span>
        </div>
        <button
          onClick={toggleMute}
          className={`px-4 py-2 rounded-md font-medium transition ${
            isMuted
              ? 'bg-red-600 hover:bg-red-700'
              : 'bg-green-600 hover:bg-green-700'
          }`}
        >
          {isMuted ? 'Unmute' : 'Mute'}
        </button>
      </div>
    </div>
  );
}
