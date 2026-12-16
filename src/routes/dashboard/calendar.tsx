import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCalendar, CalendarEvent } from '../../hooks/useCalendar';
import { UserProfile } from '../../hooks/useAuth';
import { ScheduleMeetingModal } from '../../components/calendar/ScheduleMeetingModal';
import { useLiveSession } from '../../context/LiveSessionContext';
import { apiFetch } from '../../lib/api';

interface CalendarPageProps {
  user: UserProfile | null;
}

export const CalendarPage: React.FC<CalendarPageProps> = ({ user }) => {
  const navigate = useNavigate();
  const { events, isSyncing, syncCalendar, createEvent, deleteEvent } = useCalendar(user?.id);
  const { startBrowserCapture } = useLiveSession();
  const [isScheduleOpen, setIsScheduleOpen] = useState(false);
  const [startingEventId, setStartingEventId] = useState<string | null>(null);

  const handleStartFromCalendar = async (ev: CalendarEvent) => {
    if (ev.is_completed) return;
    setStartingEventId(ev.id);
    try {
      const created = await apiFetch<{ id: string }>('/api/meetings', {
        method: 'POST',
        body: JSON.stringify({
          calendar_event_id: ev.id,
          title: ev.title,
          status: 'recording',
          started_at: new Date().toISOString(),
        }),
      });
      const targetId = created.id;

      await startBrowserCapture(targetId, ev.title, true, ev.meet_link);
      navigate(`/dashboard/live/${targetId}`);
      if (ev.meet_link) {
        window.open(ev.meet_link, '_blank', 'noopener,noreferrer');
      }
    } catch (err: any) {
      console.error('Failed to start recording from calendar:', err);
      navigate(`/dashboard/live?eventId=${ev.id}`);
    } finally {
      setStartingEventId(null);
    }
  };

  const formatTime = (isoString: string) => {
    try {
      const d = new Date(isoString);
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return isoString;
    }
  };

  const formatDate = (isoString: string) => {
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
    } catch {
      return isoString;
    }
  };

  return (
    <div className="flex flex-col w-full min-w-0 pb-16 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline-xl text-headline-xl text-navy-dark tracking-tight">Calendar Schedule</h1>
          <p className="font-body-md text-on-surface-variant text-[14px]">
            Upcoming Google Meet sessions with instant botless recording triggers
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsScheduleOpen(true)}
            className="flex items-center gap-2 px-5 py-2.5 rounded-full btn-glass-orchid font-label-md text-[13px] font-bold"
          >
            <span className="material-symbols-outlined text-[18px]">add_circle</span>
            <span>Schedule Meeting</span>
          </button>

          <button
            onClick={syncCalendar}
            disabled={isSyncing}
            className="flex items-center gap-2 px-5 py-2.5 rounded-full btn-glass-primary font-label-md text-[13px] font-bold disabled:opacity-75"
          >
            <span className={`material-symbols-outlined text-[18px] inline-flex items-center justify-center leading-none ${isSyncing ? 'animate-spin' : ''}`}>
              {isSyncing ? 'sync' : 'sync'}
            </span>
            <span>{isSyncing ? 'Syncing...' : 'Sync Google Calendar'}</span>
          </button>
        </div>
      </div>

      {/* Events List */}
      <div className="space-y-4">
        {events.length === 0 ? (
          <div className="rounded-2xl glass-card p-12 text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-primary-fixed/50 flex items-center justify-center text-primary mx-auto">
              <span className="material-symbols-outlined text-[32px]">calendar_today</span>
            </div>
            <h3 className="font-headline-lg text-[20px] text-navy-dark">No upcoming events found</h3>
            <p className="font-body-md text-on-surface-variant max-w-md mx-auto">
              Schedule a new meeting directly or sync your Google Calendar to pull upcoming calls.
            </p>
            <div className="flex items-center justify-center gap-3 flex-wrap">
              <button
                onClick={() => setIsScheduleOpen(true)}
                className="px-6 py-2.5 rounded-full btn-glass-orchid font-headline-md text-body-md font-bold"
              >
                Schedule Meeting
              </button>
              <button
                onClick={syncCalendar}
                className="px-6 py-2.5 rounded-full btn-glass-primary font-headline-md text-body-md font-bold"
              >
                Sync Calendar Now
              </button>
            </div>
          </div>
        ) : (
          events.map((ev) => (
            <div
              key={ev.id}
              className="rounded-2xl glass-card p-6 flex flex-wrap items-center justify-between gap-4 hover:border-[#26415E]/35 transition-all"
            >
              <div className="flex items-start gap-4">
                <div className="w-14 h-14 rounded-2xl bg-primary-fixed/40 flex flex-col items-center justify-center text-primary font-bold shrink-0">
                  <span className="text-[11px] uppercase tracking-wider">{formatDate(ev.start_time).split(',')[0]}</span>
                  <span className="text-[18px] leading-tight">{formatDate(ev.start_time).split(' ')[2]}</span>
                </div>
                <div>
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <h3 className="font-headline-md text-[17px] text-navy-dark font-bold">{ev.title}</h3>
                    {ev.is_completed ? (
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-label-sm text-[10px] font-bold uppercase">
                        Completed
                      </span>
                    ) : new Date(ev.end_time).getTime() < Date.now() ? (
                      <span className="px-2.5 py-0.5 rounded-full bg-surface-container text-outline font-label-sm text-[10px] font-bold uppercase">
                        Ended
                      </span>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-4 text-body-sm text-outline mt-1">
                    <span className="flex items-center gap-1">
                      <span className="material-symbols-outlined text-[16px]">schedule</span>
                      {formatTime(ev.start_time)} – {formatTime(ev.end_time)}
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <span className="material-symbols-outlined text-[16px]">group</span>
                      {ev.attendees?.length || 0} attendees
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                {ev.is_completed ? (
                  ev.completed_meeting_id && (
                    <button
                      onClick={() => navigate(`/dashboard/meetings/${ev.completed_meeting_id}`)}
                      className="px-5 py-2.5 rounded-full btn-glass-light font-label-md text-[13px] font-bold flex items-center gap-1.5"
                    >
                      <span className="material-symbols-outlined text-[18px] text-primary">article</span>
                      <span>View Transcript</span>
                    </button>
                  )
                ) : (
                  <>
                    {ev.meet_link && (
                      <a
                        href={ev.meet_link}
                        target="_blank"
                        rel="noreferrer"
                        className="px-4 py-2 rounded-full btn-glass-light font-label-md text-[13px] font-semibold flex items-center gap-1.5"
                      >
                        <span className="material-symbols-outlined text-[18px] text-emerald-600">videocam</span>
                        <span>Open Meet</span>
                      </a>
                    )}
                    <button
                      onClick={() => handleStartFromCalendar(ev)}
                      disabled={startingEventId === ev.id}
                      className="px-5 py-2.5 rounded-full btn-glass-primary font-label-md text-[13px] font-bold flex items-center gap-1.5 disabled:opacity-60"
                    >
                      <span className="material-symbols-outlined text-[18px]">mic</span>
                      <span>{startingEventId === ev.id ? 'Starting...' : 'Record Botless'}</span>
                    </button>
                  </>
                )}
                <button
                  onClick={() => deleteEvent(ev.id)}
                  title="Remove from calendar"
                  className="w-9 h-9 rounded-full btn-glass-light text-outline hover:text-error flex items-center justify-center"
                >
                  <span className="material-symbols-outlined text-[18px]">delete</span>
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <ScheduleMeetingModal
        isOpen={isScheduleOpen}
        onClose={() => setIsScheduleOpen(false)}
        onCreate={createEvent}
      />
    </div>
  );
};
