import React from 'react';
import { TranslationWindow } from '../types/websocket';

interface FinalizedListProps {
  finalizedWindows: TranslationWindow[];
}

export const FinalizedList: React.FC<FinalizedListProps> = ({
  finalizedWindows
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

  if (finalizedWindows.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          Finalized Segments
        </h2>
        <div className="text-center py-8">
          <div className="w-12 h-12 mx-auto mb-3 bg-gray-100 rounded-full flex items-center justify-center">
            <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <p className="text-gray-500">No finalized segments yet</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-gray-900">
          Finalized Segments ({finalizedWindows.length})
        </h2>
      </div>

      <div className="space-y-4 max-h-96 overflow-y-auto">
        {finalizedWindows.map((window) => (
          <div
            key={window.id}
            className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-gray-600">
                  Segment #{window.id}
                </span>
                <span className="px-2 py-1 bg-green-100 text-green-700 text-xs rounded-full">
                  Final
                </span>
              </div>
              <div className="text-xs text-gray-500">
                {formatTimestamp(window.timestamp)} • {getWindowDuration(window)}s
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="space-y-1">
                <h4 className="text-sm font-medium text-gray-700 flex items-center gap-1">
                  <div className="w-2 h-2 bg-blue-500 rounded-full" />
                  Original
                </h4>
                <div className="p-3 bg-blue-50 rounded border border-blue-200">
                  <p className="text-sm text-gray-900 leading-relaxed">
                    {window.transcript || 'No speech detected'}
                  </p>
                </div>
              </div>

              <div className="space-y-1">
                <h4 className="text-sm font-medium text-gray-700 flex items-center gap-1">
                  <div className="w-2 h-2 bg-green-500 rounded-full" />
                  Translation
                </h4>
                <div className="p-3 bg-green-50 rounded border border-green-200">
                  <p className="text-sm text-gray-900 leading-relaxed">
                    {window.translation || 'No translation available'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
