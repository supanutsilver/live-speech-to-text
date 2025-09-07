import React from 'react';
import { LanguageDirection, SessionStatus } from '../types/websocket';

interface StartStopBarProps {
  sessionStatus: SessionStatus;
  languageDirection: LanguageDirection;
  onStart: () => void;
  onStop: () => void;
  onLanguageChange: (direction: LanguageDirection) => void;
  disabled?: boolean;
}

const languageOptions: { value: LanguageDirection; label: string }[] = [
  { value: 'ja-th', label: 'Japanese → Thai' },
  { value: 'th-ja', label: 'Thai → Japanese' },
  { value: 'auto-th', label: 'Auto → Thai' },
  { value: 'auto-ja', label: 'Auto → Japanese' },
];

export const StartStopBar: React.FC<StartStopBarProps> = ({
  sessionStatus,
  languageDirection,
  onStart,
  onStop,
  onLanguageChange,
  disabled = false
}) => {
  const isActive = sessionStatus === 'live';
  const isStarting = sessionStatus === 'starting';
  const isStopping = sessionStatus === 'stopping';

  const getStatusText = () => {
    switch (sessionStatus) {
      case 'starting': return 'Starting...';
      case 'live': return 'Live Translation';
      case 'stopping': return 'Stopping...';
      case 'stopped': return 'Session Ended';
      default: return 'Ready to Start';
    }
  };

  const getStatusColor = () => {
    switch (sessionStatus) {
      case 'live': return 'text-green-600';
      case 'starting': case 'stopping': return 'text-yellow-600';
      case 'stopped': return 'text-gray-600';
      default: return 'text-blue-600';
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6 mb-6">
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <div className={`w-3 h-3 rounded-full ${
              isActive ? 'bg-green-500 animate-pulse' : 
              isStarting || isStopping ? 'bg-yellow-500 animate-pulse' : 
              'bg-gray-300'
            }`} />
            <span className={`font-medium ${getStatusColor()}`}>
              {getStatusText()}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <label htmlFor="language-select" className="text-sm font-medium text-gray-700">
              Language:
            </label>
            <select
              id="language-select"
              value={languageDirection}
              onChange={(e) => onLanguageChange(e.target.value as LanguageDirection)}
              disabled={isActive || disabled}
              className="rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
            >
              {languageOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex gap-2">
            {!isActive ? (
              <button
                onClick={onStart}
                disabled={disabled || isStarting || isStopping}
                className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
              >
                {isStarting ? 'Starting...' : 'Start Translation'}
              </button>
            ) : (
              <button
                onClick={onStop}
                disabled={isStopping}
                className="px-6 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
              >
                {isStopping ? 'Stopping...' : 'Stop Translation'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
