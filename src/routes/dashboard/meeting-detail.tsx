import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { apiFetch } from '../../lib/api';
import { DualPaneTranscript } from '../../components/transcript/DualPaneTranscript';
import { TranscriptSegment } from '../../hooks/useLiveTranscript';

export const MeetingDetailPage: React.FC = () => {
  const { meetingId } = useParams<{ meetingId: string }>();
  const navigate = useNavigate();

  const [meeting, setMeeting] = useState<any>(null);
  const [segments, setSegments] = useState<TranscriptSegment[]>([]);
  const [notes, setNotes] = useState<any[]>([]);
  const [actionItems, setActionItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!meetingId) return;

    const fetchMeetingData = async () => {
      setLoading(true);
      try {
        const data = await apiFetch<{
          meeting: any;
          transcripts: TranscriptSegment[];
          notes: any[];
          action_items: any[];
        }>(`/api/meetings/${encodeURIComponent(meetingId)}`);

        if (data.meeting) setMeeting(data.meeting);
        if (data.transcripts) setSegments(data.transcripts);
        if (data.notes) setNotes(data.notes);
        if (data.action_items) setActionItems(data.action_items);
      } catch (err) {
        console.error('Error loading meeting details:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchMeetingData();
  }, [meetingId]);

  const handleCopyTranscript = () => {
    const text = segments
      .map((s) => `[${s.speaker === 'you' ? 'Me' : 'Them'}] ${s.text}`)
      .join('\n\n');
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const formatDate = (isoString?: string) => {
    if (!isoString) return 'Recent';
    try {
      return new Date(isoString).toLocaleString('en-US', {
        dateStyle: 'medium',
        timeStyle: 'short',
      });
    } catch {
      return isoString;
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] text-center">
        <div className="w-10 h-10 border-4 border-primary-container border-t-primary rounded-full animate-spin mb-4"></div>
        <p className="font-body-md text-on-surface-variant font-medium">Loading meeting transcript...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col w-full min-w-0 pb-16 space-y-6">
      {/* Top Header Card */}
      <div className="glass-card rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/dashboard/meetings')}
            className="w-10 h-10 rounded-full btn-glass-light flex items-center justify-center text-navy-dark"
          >
            <span className="material-symbols-outlined text-[20px]">arrow_back</span>
          </button>

          <div>
            <div className="flex items-center gap-3">
              <h1 className="font-headline-lg text-headline-lg text-navy-dark tracking-tight">
                {meeting?.title || 'Meeting Transcript'}
              </h1>
              <span
                className={`px-3 py-1 rounded-full font-label-sm text-[12px] font-bold ${
                  meeting?.status === 'complete'
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-primary-fixed text-on-primary-fixed'
                }`}
              >
                {meeting?.status ? meeting.status.toUpperCase() : 'COMPLETE'}
              </span>
            </div>

            <div className="flex items-center gap-4 text-body-sm text-outline mt-1">
              <span>{formatDate(meeting?.started_at || meeting?.created_at)}</span>
              <span>•</span>
              <span>{segments.length} Transcript Segments</span>
              <span>•</span>
              <span className="text-primary font-semibold">Dual Audio (Me vs. Them)</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleCopyTranscript}
            className="flex items-center gap-2 px-5 py-2.5 rounded-full btn-glass-primary font-label-md text-[13px] font-bold"
          >
            <span className="material-symbols-outlined text-[18px]">
              {copied ? 'check' : 'content_copy'}
            </span>
            <span>{copied ? 'Copied Transcript!' : 'Copy Transcript'}</span>
          </button>
        </div>
      </div>

      {/* Summary Note Banner (if available) */}
      {notes.length > 0 && (
        <div className="p-6 rounded-2xl glass-card space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="font-headline-md text-[16px] text-navy-dark font-bold flex items-center gap-2">
              <span className="material-symbols-outlined text-secondary text-[20px]">auto_awesome</span>
              <span>AI Meeting Summary</span>
            </h3>
            <span className="px-2.5 py-0.5 rounded-full bg-secondary-fixed text-on-secondary-fixed font-label-sm text-[11px] font-bold">
              {notes[0].status?.toUpperCase() || 'SENT'}
            </span>
          </div>
          <p className="font-body-md text-on-surface-variant leading-relaxed text-[14px]">
            {notes[0].summary}
          </p>
        </div>
      )}

      {/* Action Items Box (if available) */}
      {actionItems.length > 0 && (
        <div className="p-6 rounded-2xl glass-card space-y-3">
          <h3 className="font-headline-md text-[16px] text-navy-dark font-bold flex items-center gap-2">
            <span className="material-symbols-outlined text-primary text-[20px]">task_alt</span>
            <span>Key Action Items</span>
          </h3>
          <div className="space-y-2">
            {actionItems.map((ai) => (
              <div
                key={ai.id}
                className="flex items-center justify-between p-3 rounded-xl bg-surface-container-low"
              >
                <span className="font-body-md text-navy-dark text-[14px] font-medium">{ai.description}</span>
                <span
                  className={`px-2.5 py-0.5 rounded-full font-label-sm text-[10px] font-bold ${
                    ai.status === 'done' ? 'bg-emerald-100 text-emerald-800' : 'bg-secondary-fixed text-on-secondary-fixed'
                  }`}
                >
                  {ai.status?.toUpperCase() || 'OPEN'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Full Dual-Pane Me vs. Them Transcript */}
      <div className="w-full">
        <DualPaneTranscript
          segments={segments}
          searchQuery={searchQuery}
          isRecording={false}
        />
      </div>
    </div>
  );
};
