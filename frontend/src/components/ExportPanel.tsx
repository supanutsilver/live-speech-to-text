import React from 'react';
import { TranslationWindow } from '../types/websocket';

interface ExportPanelProps {
  finalizedWindows: TranslationWindow[];
  currentWindow: TranslationWindow | null;
}

export const ExportPanel: React.FC<ExportPanelProps> = ({
  finalizedWindows,
  currentWindow
}) => {
  const getAllWindows = () => {
    const windows = [...finalizedWindows];
    if (currentWindow && currentWindow.transcript) {
      windows.push(currentWindow);
    }
    return windows.sort((a, b) => a.windowStartMs - b.windowStartMs);
  };

  const generateTranscriptText = () => {
    const windows = getAllWindows();
    if (windows.length === 0) return '';

    const lines = windows.map((window, index) => {
      const timestamp = window.timestamp.toLocaleTimeString('en-US', {
        hour12: false,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      });
      
      return [
        `=== Segment ${index + 1} (${timestamp}) ===`,
        `Original: ${window.transcript || 'No speech detected'}`,
        `Translation: ${window.translation || 'No translation available'}`,
        ''
      ].join('\n');
    });

    return [
      'Live Speech Translation Export',
      `Generated: ${new Date().toLocaleString()}`,
      `Total Segments: ${windows.length}`,
      '',
      ...lines
    ].join('\n');
  };

  const copyToClipboard = async () => {
    const text = generateTranscriptText();
    if (!text) return;

    try {
      await navigator.clipboard.writeText(text);
      // You could add a toast notification here
      console.log('Copied to clipboard');
    } catch (error) {
      console.error('Failed to copy to clipboard:', error);
    }
  };

  const downloadAsFile = () => {
    const text = generateTranscriptText();
    if (!text) return;

    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    
    link.href = url;
    link.download = `translation-${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const hasContent = finalizedWindows.length > 0 || (currentWindow && currentWindow.transcript);

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h2 className="text-lg font-semibold text-gray-900 mb-4">
        Export Translation
      </h2>

      {hasContent ? (
        <div className="space-y-4">
          <div className="text-sm text-gray-600">
            <p>Export your translation session including all finalized segments and the current window.</p>
            <p className="mt-1">
              Total segments: <span className="font-medium">{getAllWindows().length}</span>
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={copyToClipboard}
              className="flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
              Copy to Clipboard
            </button>

            <button
              onClick={downloadAsFile}
              className="flex items-center justify-center gap-2 px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              Download as .txt
            </button>
          </div>

          <div className="mt-4 p-3 bg-gray-50 rounded-lg">
            <h4 className="text-sm font-medium text-gray-700 mb-2">Preview:</h4>
            <div className="text-xs text-gray-600 font-mono whitespace-pre-wrap max-h-32 overflow-y-auto">
              {generateTranscriptText().slice(0, 200)}
              {generateTranscriptText().length > 200 && '...'}
            </div>
          </div>
        </div>
      ) : (
        <div className="text-center py-8">
          <div className="w-12 h-12 mx-auto mb-3 bg-gray-100 rounded-full flex items-center justify-center">
            <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <p className="text-gray-500">No content to export yet</p>
          <p className="text-sm text-gray-400 mt-1">Start a translation session to generate exportable content</p>
        </div>
      )}
    </div>
  );
};
