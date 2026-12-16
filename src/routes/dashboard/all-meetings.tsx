import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiFetch } from '../../lib/api';
import { UserProfile } from '../../hooks/useAuth';

interface AllMeetingsProps {
  user: UserProfile | null;
}

export const AllMeetingsPage: React.FC<AllMeetingsProps> = ({ user }) => {
  const navigate = useNavigate();
  const [meetings, setMeetings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchMeetings = async () => {
    setLoading(true);
    try {
      const data = await apiFetch<{ meetings: any[] }>('/api/meetings?status=complete');
      setMeetings((data.meetings || []).filter((m) => m.status === 'complete'));
    } catch (err) {
      console.error('Error fetching meetings:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMeetings();
  }, [user]);

  return (
    <div className="flex flex-col w-full min-w-0 pb-16 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline-xl text-headline-xl text-navy-dark tracking-tight">All Meetings</h1>
          <p className="font-body-md text-on-surface-variant text-[14px]">
            History of completed botless meetings and AI transcripts
          </p>
        </div>

        <span className="px-4 py-1.5 rounded-full bg-emerald-100 text-emerald-800 font-label-sm text-[12px] font-bold">
          {meetings.length} Completed
        </span>
      </div>

      {/* Meetings List */}
      <div className="space-y-4">
        {loading ? (
          <div className="flex items-center justify-center p-12">
            <div className="w-8 h-8 border-4 border-primary-container border-t-primary rounded-full animate-spin"></div>
          </div>
        ) : meetings.length === 0 ? (
          <div className="rounded-2xl glass-card p-12 text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-primary-fixed/50 flex items-center justify-center text-primary mx-auto">
              <span className="material-symbols-outlined text-[32px]">history_edu</span>
            </div>
            <h3 className="font-headline-lg text-[20px] text-navy-dark">No completed meetings found</h3>
            <p className="font-body-md text-on-surface-variant max-w-md mx-auto">
              Completed calls and their dual-audio Me vs. Them transcripts will appear here once a recording ends.
            </p>
            <button
              onClick={() => navigate('/dashboard/live')}
              className="px-6 py-2.5 rounded-full btn-glass-primary font-headline-md text-body-md font-bold"
            >
              Start Live Recording
            </button>
          </div>
        ) : (
          meetings.map((m) => (
            <div
              key={m.id}
              className="rounded-2xl glass-card p-6 flex flex-wrap items-center justify-between gap-4 hover:border-[#26415E]/35 transition-all"
            >
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-2xl bg-primary-fixed/40 flex items-center justify-center text-primary shrink-0">
                  <span className="material-symbols-outlined text-[24px]">history_edu</span>
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-headline-md text-[17px] text-navy-dark font-bold">{m.title}</h3>
                    <span
                      className={`px-2.5 py-0.5 rounded-full font-label-sm text-[10px] font-bold ${
                        m.status === 'recording'
                          ? 'bg-error-container text-on-error-container animate-pulse'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {m.status.toUpperCase()}
                    </span>
                  </div>
                  {m.notes && m.notes[0] && (
                    <p className="font-body-sm text-on-surface-variant text-[13px] line-clamp-1 max-w-xl">
                      {m.notes[0].summary}
                    </p>
                  )}
                  <div className="flex items-center gap-4 text-[12px] text-outline pt-1">
                    <span>
                      {m.started_at
                        ? new Date(m.started_at).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })
                        : new Date(m.created_at).toLocaleDateString()}
                    </span>
                    <span>•</span>
                    <span className="text-primary font-medium">Dual Audio (Me vs. Them)</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                {m.status === 'recording' ? (
                  <button
                    onClick={() => navigate(`/dashboard/live/${m.id}`)}
                    className="px-5 py-2.5 rounded-full btn-glass-danger font-label-md text-[13px] font-bold flex items-center gap-1.5"
                  >
                    <span className="material-symbols-outlined text-[18px]">graphic_eq</span>
                    <span>Resume Live Stream</span>
                  </button>
                ) : (
                  <button
                    onClick={() => navigate(`/dashboard/meetings/${m.id}`)}
                    className="px-5 py-2.5 rounded-full btn-glass-primary font-label-md text-[13px] font-bold flex items-center gap-1.5"
                  >
                    <span className="material-symbols-outlined text-[18px]">article</span>
                    <span>View Transcript (Me vs. Them)</span>
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
