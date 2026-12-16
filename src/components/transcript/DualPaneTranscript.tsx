import React, { useRef, useEffect, useState } from 'react';
import { TranscriptSegment } from '../../hooks/useLiveTranscript';
import { SpeakerChip } from './SpeakerChip';

interface DualPaneTranscriptProps {
  segments: TranscriptSegment[];
  activeSpeaker?: 'you' | 'them' | null;
  searchQuery?: string;
  isRecording?: boolean;
}

export const DualPaneTranscript: React.FC<DualPaneTranscriptProps> = ({
  segments,
  activeSpeaker,
  searchQuery = '',
  isRecording = true,
}) => {
  const leftScrollRef = useRef<HTMLDivElement>(null);
  const rightScrollRef = useRef<HTMLDivElement>(null);
  const stickLeftToBottomRef = useRef(true);
  const stickRightToBottomRef = useRef(true);
  const [showJumpLeft, setShowJumpLeft] = useState(false);
  const [showJumpRight, setShowJumpRight] = useState(false);

  const formatTimestamp = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Filter segments
  const youSegments = segments.filter((s) => s.speaker === 'you');
  const themSegments = segments.filter((s) => s.speaker === 'them');

  const handlePaneScroll = (
    el: HTMLDivElement | null,
    stickRef: React.MutableRefObject<boolean>,
    setShowJump: React.Dispatch<React.SetStateAction<boolean>>
  ) => {
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const nearBottom = distanceFromBottom < 80;
    stickRef.current = nearBottom;
    setShowJump(!nearBottom && el.scrollHeight > el.clientHeight + 20);
  };

  const scrollPaneToBottom = (
    el: HTMLDivElement | null,
    stickRef: React.MutableRefObject<boolean>,
    setShowJump: React.Dispatch<React.SetStateAction<boolean>>
  ) => {
    if (!el) return;
    stickRef.current = true;
    setShowJump(false);
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  };

  // Auto-scroll to bottom on new items when user hasn't scrolled up
  useEffect(() => {
    requestAnimationFrame(() => {
      if (leftScrollRef.current && stickLeftToBottomRef.current) {
        leftScrollRef.current.scrollTop = leftScrollRef.current.scrollHeight;
      }
      if (rightScrollRef.current && stickRightToBottomRef.current) {
        rightScrollRef.current.scrollTop = rightScrollRef.current.scrollHeight;
      }
    });
  }, [segments]);

  const highlightMatch = (text: string) => {
    if (!searchQuery.trim()) return text;
    const parts = text.split(new RegExp(`(${searchQuery})`, 'gi'));
    return (
      <>
        {parts.map((part, i) =>
          part.toLowerCase() === searchQuery.toLowerCase() ? (
            <span key={i} className="bg-secondary-fixed text-on-secondary-fixed font-bold px-1 rounded">
              {part}
            </span>
          ) : (
            part
          )
        )}
      </>
    );
  };

  return (
    <div className="w-full h-full flex flex-col glass-card rounded-2xl overflow-hidden">
      {/* Dual Pane Header */}
      <div className="grid grid-cols-2 bg-white/10 backdrop-blur-md border-b border-white/20 px-6 py-3.5">
        {/* Left Column Header (You) */}
        <div className="flex items-center justify-between pr-4 border-r border-outline-variant/20">
          <div className="flex items-center gap-3">
            <SpeakerChip speaker="you" isActive={activeSpeaker === 'you'} />
            <span className="font-body-sm text-outline text-[12px]">Direct Microphone</span>
          </div>
          {activeSpeaker === 'you' && (
            <div className="flex items-center gap-1">
              <span className="w-1 h-3 bg-speaker-you rounded-full animate-bounce"></span>
              <span className="w-1 h-5 bg-speaker-you rounded-full animate-bounce delay-75"></span>
              <span className="w-1 h-2 bg-speaker-you rounded-full animate-bounce delay-150"></span>
            </div>
          )}
        </div>

        {/* Right Column Header (Them) */}
        <div className="flex items-center justify-between pl-4">
          <div className="flex items-center gap-3">
            <SpeakerChip speaker="them" isActive={activeSpeaker === 'them'} />
            <span className="font-body-sm text-outline text-[12px]">System Audio Loopback</span>
          </div>
          {activeSpeaker === 'them' && (
            <div className="flex items-center gap-1">
              <span className="w-1 h-3 bg-speaker-them rounded-full animate-bounce"></span>
              <span className="w-1 h-5 bg-speaker-them rounded-full animate-bounce delay-75"></span>
              <span className="w-1 h-2 bg-speaker-them rounded-full animate-bounce delay-150"></span>
            </div>
          )}
        </div>
      </div>

      {/* Dual Transcript Content Grid */}
      <div className="grid grid-cols-2 grid-rows-1 h-[500px] md:h-[calc(100vh-320px)] min-h-[380px] max-h-[620px] overflow-hidden divide-x divide-white/20">
        {/* Left Pane: You */}
        <div className="relative h-full min-h-0">
          <div
            ref={leftScrollRef}
            onScroll={() => handlePaneScroll(leftScrollRef.current, stickLeftToBottomRef, setShowJumpLeft)}
            className="h-full overflow-y-auto overscroll-contain p-6 space-y-4 bg-transparent transcript-scroll"
          >
            {youSegments.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-8 text-outline">
                <div className="w-12 h-12 rounded-full bg-white/15 border border-white/25 flex items-center justify-center text-white mb-3">
                  <span className="material-symbols-outlined text-[24px]">mic</span>
                </div>
                <p className="font-headline-md text-[15px] text-navy-slate font-semibold">Your speech will appear here</p>
                <p className="font-body-sm text-[13px] text-outline mt-1 max-w-xs">
                  Speak through your microphone to capture your first-person stream.
                </p>
              </div>
            ) : (
              youSegments.map((seg, idx) => (
                <div
                  key={seg.id || `${seg.start_ts}-${idx}`}
                  className="relative pl-4 border-l-2 border-white/70 bg-white/10 backdrop-blur-sm rounded-r-2xl p-4 shadow-sm transition-all hover:bg-white/15"
                >
                  <div className="flex items-center justify-between text-outline font-body-sm text-[11px] mb-1.5">
                    <span className="font-bold text-navy-slate">You</span>
                    <span>{formatTimestamp(seg.start_ts)}</span>
                  </div>
                  <p className="font-body-md text-navy-dark leading-relaxed">{highlightMatch(seg.text)}</p>
                </div>
              ))
            )}
          </div>
          {showJumpLeft && (
            <button
              type="button"
              onClick={() => scrollPaneToBottom(leftScrollRef.current, stickLeftToBottomRef, setShowJumpLeft)}
              className="absolute bottom-3 right-5 px-3 py-1.5 rounded-full btn-glass-primary font-label-sm text-[11px] font-bold flex items-center gap-1"
            >
              <span className="material-symbols-outlined text-[14px]">arrow_downward</span>
              <span>Latest</span>
            </button>
          )}
        </div>

        {/* Right Pane: Them */}
        <div className="relative h-full min-h-0">
          <div
            ref={rightScrollRef}
            onScroll={() => handlePaneScroll(rightScrollRef.current, stickRightToBottomRef, setShowJumpRight)}
            className="h-full overflow-y-auto overscroll-contain p-6 space-y-4 bg-transparent transcript-scroll"
          >
            {themSegments.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-8 text-outline">
                <div className="w-12 h-12 rounded-full bg-[#FF4D80]/20 border border-[#FF9EB8]/35 flex items-center justify-center text-[#FFD2DE] mb-3">
                  <span className="material-symbols-outlined text-[24px]">volume_up</span>
                </div>
                <p className="font-headline-md text-[15px] text-navy-slate font-semibold">Meeting audio will appear here</p>
                <p className="font-body-sm text-[13px] text-outline mt-1 max-w-xs">
                  Other participants on Google Meet will be captured via loopback.
                </p>
              </div>
            ) : (
              themSegments.map((seg, idx) => (
                <div
                  key={seg.id || `${seg.start_ts}-${idx}`}
                  className="relative pl-4 border-l-2 border-[#FF85A6] bg-[#FF4D80]/15 backdrop-blur-sm rounded-r-2xl p-4 shadow-sm transition-all hover:bg-[#FF4D80]/25"
                >
                  <div className="flex items-center justify-between text-outline font-body-sm text-[11px] mb-1.5">
                    <span className="font-bold text-secondary">Them</span>
                    <span>{formatTimestamp(seg.start_ts)}</span>
                  </div>
                  <p className="font-body-md text-navy-dark leading-relaxed">{highlightMatch(seg.text)}</p>
                </div>
              ))
            )}
          </div>
          {showJumpRight && (
            <button
              type="button"
              onClick={() => scrollPaneToBottom(rightScrollRef.current, stickRightToBottomRef, setShowJumpRight)}
              className="absolute bottom-3 right-5 px-3 py-1.5 rounded-full btn-glass-orchid font-label-sm text-[11px] font-bold flex items-center gap-1"
            >
              <span className="material-symbols-outlined text-[14px]">arrow_downward</span>
              <span>Latest</span>
            </button>
          )}
        </div>
      </div>

      {/* Footer Status Bar */}
      <div className="px-6 py-3 bg-white/10 backdrop-blur-md border-t border-white/20 flex items-center justify-between text-body-sm text-white/80">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_8px_rgba(52,211,153,0.75)]"></span>
          <span className="text-white/90 text-[12px] font-medium">
            Sarvam AI Live STT Stream active ({segments.length} segments captured)
          </span>
        </div>
        <div className="flex items-center gap-4 text-[12px]">
          <span>Mic: 16kHz PCM</span>
          <span>•</span>
          <span>WASAPI Loopback: 16kHz PCM</span>
        </div>
      </div>
    </div>
  );
};
