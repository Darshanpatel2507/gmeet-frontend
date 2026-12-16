import React from 'react';

interface SpeakerChipProps {
  speaker: 'you' | 'them';
  isActive?: boolean;
}

export const SpeakerChip: React.FC<SpeakerChipProps> = ({ speaker, isActive = false }) => {
  if (speaker === 'you') {
    return (
      <div
        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-label-sm text-[12px] font-bold transition-all ${
          isActive
            ? 'bg-speaker-you text-white shadow-sm ring-2 ring-speaker-you/40 animate-pulse'
            : 'bg-primary-fixed/70 text-primary'
        }`}
      >
        <span className={`w-2 h-2 rounded-full ${isActive ? 'bg-white' : 'bg-speaker-you'}`}></span>
        <span>You</span>
      </div>
    );
  }

  return (
    <div
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-label-sm text-[12px] font-bold transition-all ${
        isActive
          ? 'bg-speaker-them text-white shadow-sm ring-2 ring-speaker-them/40 animate-pulse'
          : 'bg-secondary-fixed text-secondary'
      }`}
    >
      <span className={`w-2 h-2 rounded-full ${isActive ? 'bg-white' : 'bg-speaker-them'}`}></span>
      <span>Them (Counterparty)</span>
    </div>
  );
};
