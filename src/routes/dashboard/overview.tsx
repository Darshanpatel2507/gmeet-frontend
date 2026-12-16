import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserProfile } from '../../hooks/useAuth';
import { useCalendar } from '../../hooks/useCalendar';
import { apiFetch } from '../../lib/api';
import { ScheduleMeetingModal } from '../../components/calendar/ScheduleMeetingModal';
import { useLiveSession } from '../../context/LiveSessionContext';

interface OverviewProps {
  user: UserProfile | null;
}

export const OverviewPage: React.FC<OverviewProps> = ({ user }) => {
  const navigate = useNavigate();
  const { events, isLoading: isCalendarLoading, isSyncing, syncCalendar, createEvent } = useCalendar(user?.id);
  const { startBrowserCapture } = useLiveSession();
  const [isScheduleOpen, setIsScheduleOpen] = useState(false);

  const [stats, setStats] = useState({
    meetingsThisWeek: 0,
    pendingActionItems: 0,
    notesSent: 0,
  });
  const [recentNotes, setRecentNotes] = useState<any[]>([]);
  const [loadingNotes, setLoadingNotes] = useState(true);
  const [isStartingMeeting, setIsStartingMeeting] = useState(false);

  useEffect(() => {
    const fetchDashboardStatsAndNotes = async () => {
      setLoadingNotes(true);
      try {
        const data = await apiFetch<{
          meetings_count: number;
          pending_action_items: number;
          notes_count: number;
          recent_notes: any[];
        }>('/api/dashboard/overview');

        setStats({
          meetingsThisWeek: data.meetings_count || 0,
          pendingActionItems: data.pending_action_items || 0,
          notesSent: data.notes_count || 0,
        });

        if (data.recent_notes) {
          setRecentNotes(data.recent_notes);
        }
      } catch (e) {
        console.error('Error fetching dashboard data:', e);
      } finally {
        setLoadingNotes(false);
      }
    };

    fetchDashboardStatsAndNotes();
  }, [user]);

  const formatTime = (isoString: string) => {
    try {
      const d = new Date(isoString);
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return isoString;
    }
  };

  const handleStartLive = async (meetingTitle?: string, eventId?: string, meetLink?: string | null) => {
    setIsStartingMeeting(true);
    try {
      const title =
        meetingTitle ||
        `Live Meeting - ${new Date().toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        })}`;
      const created = await apiFetch<{ id: string }>('/api/meetings', {
        method: 'POST',
        body: JSON.stringify({
          calendar_event_id: eventId || null,
          title: title,
          status: 'recording',
          started_at: new Date().toISOString(),
        }),
      });
      const targetId = created.id;
      await startBrowserCapture(targetId, title, true, meetLink);
      navigate(`/dashboard/live/${targetId}`);
      if (meetLink) {
        window.open(meetLink, '_blank', 'noopener,noreferrer');
      }
    } catch (e) {
      console.error('Error initiating live meeting:', e);
      navigate('/dashboard/live');
    } finally {
      setIsStartingMeeting(false);
    }
  };

  const displayName = user?.full_name || (user?.email ? user.email.split('@')[0] : 'there');
  const upcomingEvents = events.filter(
    (ev) => !ev.is_completed && new Date(ev.end_time).getTime() >= Date.now()
  );

  return (
    <div className="flex flex-col w-full min-w-0 pb-16 space-y-8">
      {/* Top Ambient Glow Accents */}
      <div className="relative w-full">
        <div className="absolute -top-12 left-1/4 w-96 h-64 bg-secondary-container/20 rounded-full blur-3xl pointer-events-none -z-10"></div>
        <div className="absolute -top-10 right-1/4 w-80 h-72 bg-primary-container/15 rounded-full blur-3xl pointer-events-none -z-10"></div>

        {/* Quick Action / Top Context Row */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <span className="font-label-sm text-label-sm text-secondary tracking-wider uppercase font-bold">
                Executive Overview
              </span>
              <span className="w-1 h-1 rounded-full bg-outline-variant"></span>
              <span className="font-label-sm text-label-sm text-on-surface-variant flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block animate-pulse"></span>
                Connected to AWS RDS
              </span>
            </div>
            <h1 className="font-headline-xl text-headline-xl text-navy-dark tracking-tight mt-0.5">
              Welcome back, {displayName}
            </h1>
          </div>

          {/* Action Pill Group */}
          <div className="flex items-center gap-3 flex-wrap">
            <button
              onClick={() => setIsScheduleOpen(true)}
              className="flex items-center gap-2 px-5 py-2.5 rounded-full btn-glass-light text-navy-dark font-label-md text-label-md font-bold"
            >
              <span className="material-symbols-outlined text-[18px] text-primary">add_circle</span>
              <span>Schedule Meeting</span>
            </button>
            <button
              onClick={syncCalendar}
              disabled={isSyncing}
              className="flex items-center gap-2 px-5 py-2.5 rounded-full btn-glass-primary font-label-md text-label-md disabled:opacity-75"
            >
              <span className={`material-symbols-outlined text-[18px] inline-flex items-center justify-center leading-none ${isSyncing ? 'animate-spin' : ''}`}>
                {isSyncing ? 'sync' : 'calendar_add_on'}
              </span>
              <span>{isSyncing ? 'Syncing...' : 'Sync Google Calendar'}</span>
            </button>
            <button
              onClick={() => handleStartLive()}
              disabled={isStartingMeeting}
              className="flex items-center gap-2 px-5 py-2.5 rounded-full btn-glass-orchid font-label-md text-label-md font-bold"
            >
              <span className="material-symbols-outlined text-[18px]">mic</span>
              <span>{isStartingMeeting ? 'Starting...' : 'Start Live Recording'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Row of 3 Stat Cards (Real PostgreSQL Counts) */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full">
        {/* Stat Card 1: Meetings this week */}
        <div className="relative overflow-hidden rounded-2xl glass-card p-6 hover:border-white/40 transition-all duration-300 group">
          <div className="flex items-start justify-between">
            <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center text-[#FFD2DE]">
              <span className="material-symbols-outlined text-[26px]">calendar_month</span>
            </div>
            <span className="text-white/60 p-1">
              <span className="material-symbols-outlined text-[20px]">more_horiz</span>
            </span>
          </div>
          <div className="mt-4">
            <p className="font-body-md text-body-md text-on-surface-variant font-medium">Recorded Meetings</p>
            <div className="flex items-baseline gap-3 mt-1">
              <span className="font-display-hero text-[44px] leading-tight text-navy-dark tracking-tight">
                {stats.meetingsThisWeek}
              </span>
              <span className="inline-flex items-center gap-1 font-label-sm text-label-sm text-[#FFD2DE] font-bold bg-white/15 border border-white/20 px-2.5 py-0.5 rounded-full">
                <span className="material-symbols-outlined text-[14px]">graphic_eq</span>
                In RDS
              </span>
            </div>
          </div>
        </div>

        {/* Stat Card 2: Pending action items */}
        <div className="relative overflow-hidden rounded-2xl glass-card p-6 hover:border-white/40 transition-all duration-300 group">
          <div className="flex items-start justify-between">
            <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center text-[#FFD2DE]">
              <span className="material-symbols-outlined text-[26px]">task_alt</span>
            </div>
            <span className="text-white/60 p-1">
              <span className="material-symbols-outlined text-[20px]">more_horiz</span>
            </span>
          </div>
          <div className="mt-4">
            <p className="font-body-md text-body-md text-on-surface-variant font-medium">Pending action items</p>
            <div className="flex items-baseline gap-3 mt-1">
              <span className="font-display-hero text-[44px] leading-tight text-navy-dark tracking-tight">
                {stats.pendingActionItems}
              </span>
              <span className="inline-flex items-center gap-1 font-label-sm text-label-sm text-[#FFB0C6] font-bold bg-white/15 border border-white/20 px-2.5 py-0.5 rounded-full">
                <span className="material-symbols-outlined text-[14px]">schedule</span>Open
              </span>
            </div>
          </div>
        </div>

        {/* Stat Card 3: Notes sent */}
        <div className="relative overflow-hidden rounded-2xl glass-card p-6 hover:border-white/40 transition-all duration-300 group">
          <div className="flex items-start justify-between">
            <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center text-[#FFD2DE]">
              <span className="material-symbols-outlined text-[26px]">mark_email_read</span>
            </div>
            <span className="text-white/60 p-1">
              <span className="material-symbols-outlined text-[20px]">more_horiz</span>
            </span>
          </div>
          <div className="mt-4">
            <p className="font-body-md text-body-md text-on-surface-variant font-medium">Auto-notes generated</p>
            <div className="flex items-baseline gap-3 mt-1">
              <span className="font-display-hero text-[44px] leading-tight text-navy-dark tracking-tight">
                {stats.notesSent}
              </span>
              <span className="inline-flex items-center gap-1 font-label-sm text-label-sm text-[#FFD2DE] font-bold bg-white/15 border border-white/20 px-2.5 py-0.5 rounded-full">
                <span className="material-symbols-outlined text-[14px]">check_circle</span>All time
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Main Grid: Upcoming Meetings & Recent Notes */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 w-full">
        {/* Left Column (8 cols): Upcoming Meetings */}
        <div className="lg:col-span-8 flex flex-col space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-headline-lg text-headline-lg text-navy-dark">Upcoming meetings</h2>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setIsScheduleOpen(true)}
                className="px-3 py-1.5 rounded-full btn-glass-orchid font-label-md text-[13px] font-bold flex items-center gap-1 select-none"
              >
                <span className="material-symbols-outlined text-[16px] inline-flex items-center justify-center leading-none">add</span>
                <span>Add meeting</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/dashboard/calendar')}
                className="px-3 py-1.5 rounded-full btn-glass-chip-slate font-label-md text-[13px] font-bold flex items-center gap-1 select-none"
              >
                <span>View calendar</span>
                <span className="material-symbols-outlined text-[16px] inline-flex items-center justify-center leading-none">arrow_forward</span>
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {upcomingEvents.length === 0 ? (
              <div className="rounded-2xl glass-card p-8 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-primary-fixed/50 flex items-center justify-center text-primary mx-auto">
                  <span className="material-symbols-outlined text-[24px]">calendar_today</span>
                </div>
                <h4 className="font-headline-md text-navy-dark font-semibold">No upcoming meetings</h4>
                <p className="font-body-sm text-on-surface-variant max-w-sm mx-auto">
                  Schedule a new meeting here or click Sync Google Calendar to pull upcoming Google Meet calls.
                </p>
                <div className="flex items-center justify-center gap-3 flex-wrap">
                  <button
                    onClick={() => setIsScheduleOpen(true)}
                    className="px-5 py-2 rounded-full btn-glass-orchid font-label-md text-[13px] font-bold"
                  >
                    Schedule Meeting
                  </button>
                  <button
                    onClick={syncCalendar}
                    disabled={isSyncing}
                    className="px-5 py-2 rounded-full btn-glass-primary font-label-md text-[13px] font-bold"
                  >
                    {isSyncing ? 'Syncing...' : 'Sync Google Calendar'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="glass-card rounded-3xl overflow-hidden divide-y divide-white/15">
                {upcomingEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className="p-5 flex flex-wrap items-center justify-between gap-4 hover:bg-white/10 transition-colors"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-white/15 border border-white/25 flex flex-col items-center justify-center text-white font-bold shadow-sm">
                        <span className="text-[11px] uppercase">Cal</span>
                        <span className="material-symbols-outlined text-[18px]">event</span>
                      </div>
                      <div>
                        <h3 className="font-headline-md text-[16px] text-navy-dark font-bold">{ev.title}</h3>
                        <div className="flex items-center gap-3 text-body-sm text-outline mt-0.5">
                          <span className="flex items-center gap-1">
                            <span className="material-symbols-outlined text-[16px]">schedule</span>
                            {formatTime(ev.start_time)}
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
                      {ev.meet_link && (
                        <a
                          href={ev.meet_link}
                          target="_blank"
                          rel="noreferrer"
                          className="px-4 py-2 rounded-full btn-glass-light font-label-md text-[12px] font-semibold flex items-center gap-1.5"
                        >
                          <span className="material-symbols-outlined text-[16px] text-emerald-600">videocam</span>
                          <span>Join Meet</span>
                        </a>
                      )}
                      <button
                        onClick={() => handleStartLive(ev.title, ev.id, ev.meet_link)}
                        disabled={isStartingMeeting}
                        className="px-4 py-2 rounded-full btn-glass-primary font-label-md text-[12px] font-bold flex items-center gap-1.5 disabled:opacity-60"
                      >
                        <span className="material-symbols-outlined text-[16px]">mic</span>
                        <span>Record Call</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column (4 cols): Recent Notes */}
        <div className="lg:col-span-4 flex flex-col space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-headline-lg text-headline-lg text-navy-dark">Recent notes</h2>
            <button
              type="button"
              onClick={() => navigate('/dashboard/action-items')}
              className="px-3.5 py-1.5 rounded-full btn-glass-orchid font-label-md text-[13px] font-bold select-none"
            >
              Action items
            </button>
          </div>

          <div className="space-y-3">
            {recentNotes.length === 0 ? (
              <div className="rounded-2xl glass-card p-6 text-center space-y-2">
                <span className="material-symbols-outlined text-outline text-[28px]">description</span>
                <p className="font-headline-md text-[14px] text-navy-dark font-medium">No notes generated yet</p>
                <p className="font-body-sm text-outline text-[12px]">
                  When you record and conclude meetings, automated AI summaries will appear here.
                </p>
              </div>
            ) : (
              recentNotes.map((note, idx) => (
                <div
                  key={idx}
                  onClick={() => navigate(`/dashboard/meetings/${note.meeting_id}`)}
                  className="rounded-2xl glass-card p-5 space-y-2 hover:shadow-md hover:border-[#26415E]/35 cursor-pointer transition-all"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="font-headline-md text-[14px] text-navy-dark font-bold leading-snug">
                      {note.meetings?.title || 'Meeting Summary'}
                    </h4>
                    <span
                      className={`px-2.5 py-0.5 rounded-full font-label-sm text-[10px] font-bold shrink-0 ${
                        note.status === 'sent'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-secondary-fixed text-on-secondary-fixed'
                      }`}
                    >
                      {note.status ? note.status.toUpperCase() : 'SENT'}
                    </span>
                  </div>
                  <p className="font-body-sm text-on-surface-variant text-[13px] line-clamp-2 leading-relaxed">
                    {note.summary}
                  </p>
                  <div className="flex items-center justify-between text-[11px] text-outline pt-1">
                    <span>
                      {note.created_at ? new Date(note.created_at).toLocaleDateString() : 'Recent'}
                    </span>
                    <span className="material-symbols-outlined text-[16px] text-primary">arrow_forward</span>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Botless Trust Banner */}
          <div className="mt-4 p-5 rounded-2xl glass-card text-white space-y-2">
            <div className="flex items-center gap-2 text-[#D5DCE8] font-bold text-[13px]">
              <span className="material-symbols-outlined text-[18px]">verified_user</span>
              <span>100% Botless Audio Pipeline</span>
            </div>
            <p className="font-body-sm text-white/85 text-[12px] leading-relaxed">
              Audio is captured straight from your device's audio subsystem via WASAPI. No external bot or visible attendee ever joins your calls.
            </p>
          </div>
        </div>
      </section>

      <ScheduleMeetingModal
        isOpen={isScheduleOpen}
        onClose={() => setIsScheduleOpen(false)}
        onCreate={createEvent}
      />
    </div>
  );
};
