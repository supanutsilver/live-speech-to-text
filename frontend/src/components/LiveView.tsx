import React from 'react';
import { TranslationWindow } from '../types/websocket';

interface LiveViewProps {
  currentWindow: TranslationWindow | null;
  windowIndex: number;
  isLive: boolean;
}

export const LiveView: React.FC<LiveViewProps> = ({
  currentWindow,
  windowIndex,
  isLive
}) => {
  const formatTimestamp = (timestamp: Date) => {
    return timestamp.toLocaleTimeString('en-US', {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  const getWindowDuration = (window: TranslationWindow) => {
    return ((window.windowEndMs - window.windowStartMs) / 1000).toFixed(1);
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6 mb-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-gray-900">
          Current Window {isLive && `#${windowIndex}`}
        </h2>
        {isLive && (
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
            <span className="text-sm text-red-600 font-medium">LIVE</span>
          </div>
        )}
      </div>

      {currentWindow ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-sm text-gray-500">
            <span>Window Duration: {getWindowDuration(currentWindow)}s</span>
            <span>Updated: {formatTimestamp(currentWindow.timestamp)}</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <h3 className="font-medium text-gray-700">Original</h3>
                <div className="w-2 h-2 bg-blue-500 rounded-full" />
              </div>
              <div className="min-h-[100px] p-4 bg-blue-50 rounded-lg border border-blue-200">
                {currentWindow.transcript ? (
                  <p className="text-gray-900 leading-relaxed">
                    {currentWindow.transcript}
                  </p>
                ) : (
                  <p className="text-gray-500 italic">
                    {isLive ? 'Listening...' : 'No speech detected'}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <h3 className="font-medium text-gray-700">Translation</h3>
                <div className="w-2 h-2 bg-green-500 rounded-full" />
              </div>
              <div className="min-h-[100px] p-4 bg-green-50 rounded-lg border border-green-200">
                {currentWindow.translation ? (
                  <p className="text-gray-900 leading-relaxed">
                    {currentWindow.translation}
                  </p>
                ) : (
                  <p className="text-gray-500 italic">
                    {currentWindow.transcript ? 'Translating...' : 'Waiting for speech...'}
                  </p>
                )}
              </div>
            </div>
          </div>

          {currentWindow.isFinal && (
            <div className="flex items-center justify-center">
              <span className="px-3 py-1 bg-gray-100 text-gray-600 text-sm rounded-full">
                Final Window
              </span>
            </div>
          )}
        </div>
      ) : (
        <div className="text-center py-12">
          <div className="w-16 h-16 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
            <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
            </svg>
          </div>
          <p className="text-gray-500">
            {isLive ? 'Waiting for speech...' : 'Start translation to see live results'}
          </p>
        </div>
      )}
    </div>
  );
};
