import React from 'react';
import { ConnectionStatus, SessionStatus } from '../types/websocket';

interface StatusBarProps {
  connectionStatus: ConnectionStatus;
  sessionStatus: SessionStatus;
  packetsPerSecond: number;
  latencyMs: number | null;
  hasAudioPermission: boolean | null;
  audioError: string | null;
}

export const StatusBar: React.FC<StatusBarProps> = ({
  connectionStatus,
  sessionStatus,
  packetsPerSecond,
  latencyMs,
  hasAudioPermission,
  audioError
}) => {
  const getConnectionStatusColor = () => {
    switch (connectionStatus) {
      case 'connected':
      case 'ready':
        return 'text-green-600';
      case 'connecting':
        return 'text-yellow-600';
      case 'error':
        return 'text-red-600';
      default:
        return 'text-gray-600';
    }
  };

  const getConnectionStatusText = () => {
    switch (connectionStatus) {
      case 'connecting':
        return 'Connecting...';
      case 'connected':
        return 'Connected';
      case 'ready':
        return 'Ready';
      case 'error':
        return 'Connection Error';
      default:
        return 'Disconnected';
    }
  };

  const getMicrophoneStatus = () => {
    if (audioError) {
      return { text: 'Microphone Error', color: 'text-red-600' };
    }
    if (hasAudioPermission === null) {
      return { text: 'Permission Unknown', color: 'text-gray-600' };
    }
    if (hasAudioPermission === false) {
      return { text: 'Permission Denied', color: 'text-red-600' };
    }
    if (sessionStatus === 'live') {
      return { text: 'Recording', color: 'text-green-600' };
    }
    return { text: 'Ready', color: 'text-green-600' };
  };

  const micStatus = getMicrophoneStatus();

  return (
    <div className="bg-white rounded-lg shadow-md p-4">
      <h3 className="text-sm font-medium text-gray-700 mb-3">System Status</h3>
      
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${
            connectionStatus === 'ready' ? 'bg-green-500' :
            connectionStatus === 'connected' ? 'bg-blue-500' :
            connectionStatus === 'connecting' ? 'bg-yellow-500 animate-pulse' :
            connectionStatus === 'error' ? 'bg-red-500' :
            'bg-gray-300'
          }`} />
          <div>
            <div className="text-xs text-gray-500">WebSocket</div>
            <div className={`text-sm font-medium ${getConnectionStatusColor()}`}>
              {getConnectionStatusText()}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${
            micStatus.color.includes('green') ? 'bg-green-500' :
            micStatus.color.includes('red') ? 'bg-red-500' :
            'bg-gray-300'
          }`} />
          <div>
            <div className="text-xs text-gray-500">Microphone</div>
            <div className={`text-sm font-medium ${micStatus.color}`}>
              {micStatus.text}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${
            packetsPerSecond > 0 ? 'bg-blue-500 animate-pulse' : 'bg-gray-300'
          }`} />
          <div>
            <div className="text-xs text-gray-500">Audio Packets</div>
            <div className="text-sm font-medium text-gray-900">
              {packetsPerSecond.toFixed(1)}/sec
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${
            latencyMs !== null && latencyMs < 2000 ? 'bg-green-500' :
            latencyMs !== null && latencyMs < 5000 ? 'bg-yellow-500' :
            latencyMs !== null ? 'bg-red-500' :
            'bg-gray-300'
          }`} />
          <div>
            <div className="text-xs text-gray-500">Latency</div>
            <div className="text-sm font-medium text-gray-900">
              {latencyMs !== null ? `${latencyMs}ms` : 'N/A'}
            </div>
          </div>
        </div>
      </div>

      {audioError && (
        <div className="mt-3 p-2 bg-red-50 border border-red-200 rounded text-sm text-red-700">
          <strong>Audio Error:</strong> {audioError}
        </div>
      )}
    </div>
  );
};
