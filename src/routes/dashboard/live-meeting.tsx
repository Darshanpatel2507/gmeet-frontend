import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { useLiveTranscript } from '../../hooks/useLiveTranscript';
import { useCalendar, CalendarEvent } from '../../hooks/useCalendar';
import { DualPaneTranscript } from '../../components/transcript/DualPaneTranscript';
import { useLiveSession } from '../../context/LiveSessionContext';
import { apiFetch } from '../../lib/api';
import { ScheduleMeetingModal } from '../../components/calendar/ScheduleMeetingModal';

interface LiveMeetingProps {
  userId?: string;
}

export const LiveMeetingPage: React.FC<LiveMeetingProps> = ({ userId }) => {
  const { meetingId: paramId } = useParams<{ meetingId: string }>();
  const [searchParams] = useSearchParams();
  const preselectedEventId = searchParams.get('eventId');
  const navigate = useNavigate();

  const { events: calendarEvents, isLoading: isCalendarLoading, syncCalendar, createEvent, isSyncing } = useCalendar(userId);
  const [isScheduleOpen, setIsScheduleOpen] = useState(false);

  const {
    activeMeetingId: sessionMeetingId,
    activeMeetingTitle: sessionMeetingTitle,
    activeMeetLink,
    isLiveActive,
    isBrowserCapturing,
    isTabAudioConnected,
    tabAudioMessage,
    isCheckingActive,
    micVolume,
    tabVolume,
    startBrowserCapture,
    connectTabAudio,
    markMeetingEnded,
  } = useLiveSession();

  // States
  const [selectedCalendarEvent, setSelectedCalendarEvent] = useState<CalendarEvent | null>(null);
  const [activeMeetingId, setActiveMeetingId] = useState<string | null>(paramId || null);
  const [meetingTitle, setMeetingTitle] = useState<string>('');
  const [meetingMeetLink, setMeetingMeetLink] = useState<string | null>(null);
  const [isApproved, setIsApproved] = useState<boolean>(false);
  const [captureTabAudio, setCaptureTabAudio] = useState<boolean>(true);
  const [isStarting, setIsStarting] = useState<boolean>(false);
  const [isEnding, setIsEnding] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [copied, setCopied] = useState(false);

  // 0. If on /dashboard/live (no paramId) and a live stream is active, show the live stream page
  useEffect(() => {
    if (!paramId && !isCheckingActive && isLiveActive && sessionMeetingId) {
      navigate(`/dashboard/live/${sessionMeetingId}`, { replace: true });
    }
  }, [paramId, isCheckingActive, isLiveActive, sessionMeetingId, navigate]);

  // 1. If paramId is passed, load that meeting (or sync from active LiveSessionContext)
  useEffect(() => {
    if (!paramId) {
      setActiveMeetingId(null);
      setIsApproved(false);
      return;
    }

    setActiveMeetingId(paramId);
    if (sessionMeetingId === paramId && isLiveActive) {
      if (sessionMeetingTitle) setMeetingTitle(sessionMeetingTitle);
      setIsApproved(true);
    }

    apiFetch<{ meeting: any }>(`/api/meetings/${encodeURIComponent(paramId)}`)
      .then(({ meeting: data }) => {
        if (data) {
          setActiveMeetingId(data.id);
          setMeetingTitle(data.title);
          if (data.calendar_events?.meet_link) {
            setMeetingMeetLink(data.calendar_events.meet_link);
          }
          if (sessionMeetingId === paramId && isLiveActive) {
            setIsApproved(true);
          } else if (data.status === 'complete') {
            setIsApproved(false);
          }
        }
      })
      .catch(() => {});
  }, [paramId, sessionMeetingId, sessionMeetingTitle, isLiveActive]);

  const upcomingCalendarEvents = calendarEvents.filter(
    (ev) => !ev.is_completed && new Date(ev.end_time).getTime() >= Date.now()
  );

  // 2. Set default (or ?eventId=) calendar meeting if available and none selected
  useEffect(() => {
    if (upcomingCalendarEvents.length > 0 && !paramId) {
      if (preselectedEventId) {
        const match = upcomingCalendarEvents.find((ev) => ev.id === preselectedEventId);
        if (match) {
          setSelectedCalendarEvent(match);
          return;
        }
      }
      if (!selectedCalendarEvent || !upcomingCalendarEvents.some((ev) => ev.id === selectedCalendarEvent.id)) {
        setSelectedCalendarEvent(upcomingCalendarEvents[0]);
      }
    } else if (upcomingCalendarEvents.length === 0 && selectedCalendarEvent && !paramId) {
      setSelectedCalendarEvent(null);
    }
  }, [calendarEvents, selectedCalendarEvent, paramId, preselectedEventId]);

  const { segments, activeSpeaker, status, duration, themVolume: remoteThemVolume, endMeeting, isConnected } =
    useLiveTranscript(isApproved && activeMeetingId ? activeMeetingId : undefined);

  // 3. User Approves and Starts Recording
  const handleApproveAndStartRecording = async () => {
    if (!selectedCalendarEvent && !activeMeetingId) {
      alert('Please select a scheduled calendar meeting to record.');
      return;
    }

    setIsStarting(true);
    try {
      let targetMeetingId: string = activeMeetingId || '';
      const title = selectedCalendarEvent ? selectedCalendarEvent.title : meetingTitle || 'Calendar Meeting';
      const meetLink = selectedCalendarEvent?.meet_link || meetingMeetLink || activeMeetLink;

      if (!targetMeetingId) {
        const newMeeting = await apiFetch<{ id: string }>('/api/meetings', {
          method: 'POST',
          body: JSON.stringify({
            calendar_event_id: selectedCalendarEvent?.id || null,
            title: title,
            status: 'recording',
            started_at: new Date().toISOString(),
          }),
        });
        targetMeetingId = newMeeting.id;
        setActiveMeetingId(targetMeetingId);
        setMeetingTitle(title);
      } else {
        await apiFetch(`/api/meetings/${encodeURIComponent(targetMeetingId)}`, {
          method: 'PATCH',
          body: JSON.stringify({ status: 'recording', started_at: new Date().toISOString() }),
        });
      }

      if (meetLink) {
        setMeetingMeetLink(meetLink);
      }

      // Start mic + automatic backend WASAPI loopback audio capture (persisted in LiveSessionContext)
      await startBrowserCapture(targetMeetingId, title, captureTabAudio, meetLink);
      setIsApproved(true);
      if (!paramId) {
        navigate(`/dashboard/live/${targetMeetingId}`, { replace: true });
      }
      if (meetLink) {
        window.open(meetLink, '_blank', 'noopener,noreferrer');
      }
    } catch (err: any) {
      console.error('Failed to start recording session:', err);
      alert(`Could not initialize audio capture: ${err.message || err}`);
    } finally {
      setIsStarting(false);
    }
  };

  const handleEndMeeting = async () => {
    setIsEnding(true);
    const endedId = activeMeetingId;
    markMeetingEnded(endedId);
    endMeeting();

    setTimeout(() => {
      setIsEnding(false);
      if (endedId) {
        navigate(`/dashboard/meetings/${endedId}`);
      } else {
        navigate('/dashboard/meetings');
      }
    }, 1200);
  };

  const formatDuration = (totalSeconds: number) => {
    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    if (hrs > 0) {
      return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const formatTime = (isoString?: string) => {
    if (!isoString) return '';
    try {
      return new Date(isoString).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return isoString;
    }
  };

  if (!paramId && isCheckingActive) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] text-center">
        <div className="w-10 h-10 border-4 border-primary-container border-t-primary rounded-full animate-spin mb-4"></div>
        <p className="font-body-md text-on-surface-variant">Checking for active live stream...</p>
      </div>
    );
  }

  // If NOT yet approved and recording is not active, show the Scheduled Calendar Meeting Selector & Approval Screen
  if (!isApproved) {
    return (
      <div className="flex flex-col w-full min-w-0 pb-16 space-y-6 max-w-4xl mx-auto">
        <div className="text-center space-y-2 pt-4">
          <div className="w-14 h-14 rounded-2xl bg-[#26415E] text-white flex items-center justify-center mx-auto shadow-md mb-2">
            <span className="material-symbols-outlined text-[32px]">mic</span>
          </div>
          <h1 className="font-headline-xl text-headline-xl text-navy-dark tracking-tight">
            Start Botless Call Recording
          </h1>
          <p className="font-body-md text-on-surface-variant max-w-lg mx-auto">
            Select an upcoming scheduled Google Meet call to record and transcribe with Sarvam AI.
          </p>
        </div>

        {/* Meeting Selection Card */}
        <div className="glass-card rounded-3xl p-8 space-y-6">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h3 className="font-headline-md text-navy-dark font-bold flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[22px]">calendar_today</span>
              <span>1. Select Scheduled Calendar Meeting</span>
            </h3>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setIsScheduleOpen(true)}
                className="px-3.5 py-1.5 rounded-full btn-glass-orchid font-label-md text-[12px] font-bold flex items-center gap-1.5 select-none"
              >
                <span className="material-symbols-outlined text-[16px] inline-flex items-center justify-center leading-none">
                  add_circle
                </span>
                <span>Add Meeting</span>
              </button>
              <button
                type="button"
                onClick={syncCalendar}
                disabled={isSyncing}
                className="px-3.5 py-1.5 rounded-full btn-glass-chip-slate font-label-md text-[12px] font-bold flex items-center gap-1.5 select-none disabled:opacity-65 disabled:pointer-events-none"
              >
                <span
                  className={`material-symbols-outlined text-[16px] inline-flex items-center justify-center leading-none w-4 h-4 ${
                    isSyncing ? 'animate-spin' : ''
                  }`}
                >
                  sync
                </span>
                <span>{isSyncing ? 'Syncing...' : 'Sync Calendar'}</span>
              </button>
            </div>
          </div>

          {isCalendarLoading ? (
            <div className="flex items-center justify-center p-8">
              <div className="w-8 h-8 border-4 border-primary-container border-t-primary rounded-full animate-spin"></div>
            </div>
          ) : upcomingCalendarEvents.length === 0 ? (
            <div className="p-6 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 text-center space-y-3">
              <p className="font-headline-md text-[15px] text-navy-dark font-semibold">
                No upcoming scheduled meetings found
              </p>
              <p className="font-body-sm text-outline max-w-sm mx-auto text-[13px]">
                Schedule a new meeting right now or sync your Google Calendar to display upcoming calls for recording.
              </p>
              <div className="flex items-center justify-center gap-3 flex-wrap">
                <button
                  onClick={() => setIsScheduleOpen(true)}
                  className="px-5 py-2 rounded-full btn-glass-orchid font-label-md text-[12px] font-bold"
                >
                  Schedule Meeting
                </button>
                <button
                  onClick={syncCalendar}
                  className="px-5 py-2 rounded-full btn-glass-primary font-label-md text-[12px] font-bold"
                >
                  Sync Google Calendar
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {upcomingCalendarEvents.map((ev) => {
                const isSelected = selectedCalendarEvent?.id === ev.id;
                return (
                  <div
                    key={ev.id}
                    onClick={() => setSelectedCalendarEvent(ev)}
                    className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${
                      isSelected
                        ? 'border-white/60 bg-white/20 shadow-sm ring-2 ring-white/30'
                        : 'border-white/20 bg-white/10 hover:bg-white/15'
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <div
                        className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${
                          isSelected ? 'border-white bg-white text-[#1C0209]' : 'border-white/40'
                        }`}
                      >
                        {isSelected && <span className="material-symbols-outlined text-[16px]">check</span>}
                      </div>

                      <div>
                        <h4 className="font-headline-md text-[15px] text-navy-dark font-bold">{ev.title}</h4>
                        <div className="flex items-center gap-3 text-[12px] text-outline mt-0.5">
                          <span>
                            {formatTime(ev.start_time)} – {formatTime(ev.end_time)}
                          </span>
                          <span>•</span>
                          <span>{ev.attendees?.length || 0} attendees</span>
                        </div>
                      </div>
                    </div>

                    {ev.meet_link && (
                      <a
                        href={ev.meet_link}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="px-3.5 py-1.5 rounded-full btn-glass-light font-label-sm text-[12px] font-semibold flex items-center gap-1"
                      >
                        <span className="material-symbols-outlined text-[16px] text-emerald-600">videocam</span>
                        <span>Open Meet</span>
                      </a>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Audio Configuration & Permissions Approval */}
          <div className="pt-4 border-t border-white/15 space-y-4">
            <h3 className="font-headline-md text-navy-dark font-bold flex items-center gap-2">
              <span className="material-symbols-outlined text-secondary text-[22px]">tune</span>
              <span>2. Audio Sources Approval</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Mic Source */}
              <div className="p-4 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-white/15 text-white flex items-center justify-center">
                    <span className="material-symbols-outlined text-[20px]">mic</span>
                  </div>
                  <div>
                    <p className="font-headline-md text-[14px] text-navy-dark font-bold">Your Voice (Me)</p>
                    <p className="font-body-sm text-outline text-[12px]">Default Microphone</p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 font-label-sm text-[11px] font-bold">
                  Ready
                </span>
              </div>

              {/* Loopback / Screen Audio Source */}
              <div className="p-4 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-white/15 text-white flex items-center justify-center">
                    <span className="material-symbols-outlined text-[20px]">volume_up</span>
                  </div>
                  <div>
                    <p className="font-headline-md text-[14px] text-navy-dark font-bold">Meeting Audio (Them)</p>
                    <p className="font-body-sm text-outline text-[12px]">Automatic System Audio (WASAPI)</p>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={captureTabAudio}
                  aria-label="Enable Meeting Audio (Them)"
                  onClick={() => setCaptureTabAudio((prev) => !prev)}
                  className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-300 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-[#26415E]/40 ${
                    captureTabAudio ? 'bg-[#26415E]' : 'bg-[#CBD5E1]'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow-md transition-transform duration-300 ease-out ${
                      captureTabAudio ? 'translate-x-[24px]' : 'translate-x-[4px]'
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>

          {/* User Approval Start Button */}
          <div className="pt-2 text-center">
            <button
              onClick={handleApproveAndStartRecording}
              disabled={isStarting || (!selectedCalendarEvent && !activeMeetingId)}
              className="w-full py-4 rounded-full btn-glass-primary font-headline-md text-[16px] font-bold disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <span className="material-symbols-outlined text-[22px]">play_circle</span>
              <span>
                {isStarting
                  ? 'Connecting Audio & Sarvam AI...'
                  : selectedCalendarEvent
                  ? `Approve & Start Recording "${selectedCalendarEvent.title}"`
                  : 'Select a Calendar Meeting to Record'}
              </span>
            </button>
            <p className="font-body-sm text-outline text-[12px] mt-2">
              Captures your microphone and attendee speaker audio automatically, and opens Google Meet when available.
            </p>
          </div>
        </div>

        <ScheduleMeetingModal
          isOpen={isScheduleOpen}
          onClose={() => setIsScheduleOpen(false)}
          onCreate={createEvent}
          onCreated={(created) => setSelectedCalendarEvent(created)}
        />
      </div>
    );
  }

  // Active Live Recording View (Once Approved)
  return (
    <div className="flex flex-col w-full min-w-0 pb-16 space-y-6">
      {/* Top Meeting Header Card */}
      <div className="glass-card rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-secondary-fixed/50 flex items-center justify-center text-secondary">
            <span className="material-symbols-outlined text-[28px]">graphic_eq</span>
          </div>

          <div>
            <div className="flex items-center gap-3">
              <h1 className="font-headline-lg text-headline-lg text-navy-dark tracking-tight">
                {meetingTitle || selectedCalendarEvent?.title || 'Live Meeting'}
              </h1>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-error-container text-on-error-container font-label-sm text-[12px] font-bold">
                <span className="w-2 h-2 rounded-full bg-error animate-pulse"></span>
                <span>RECORDING ACTIVE</span>
              </span>
            </div>

            <div className="flex items-center gap-4 text-body-sm text-outline mt-1">
              <span className="flex items-center gap-1 font-semibold text-navy-slate">
                <span className="material-symbols-outlined text-[16px]">timer</span>
                {formatDuration(duration)}
              </span>
              <span>•</span>
              <span className="flex items-center gap-1 text-emerald-600 font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                {isConnected ? 'Sarvam AI STT Streaming' : 'Audio Stream Ingesting...'}
              </span>
            </div>
          </div>
        </div>

        {/* Action Controls & Volume VU Meters */}
        <div className="flex items-center gap-4">
          {/* Live Audio Activity Bars */}
          <div className="flex items-center gap-3 bg-white/15 backdrop-blur-md px-4 py-2 rounded-full border border-white/25">
            {/* Mic Level */}
            <div className="flex items-center gap-1.5">
              <span className="font-label-sm text-[11px] font-bold text-white">Mic</span>
              <div className="w-12 h-2 bg-white/15 rounded-full overflow-hidden">
                <div
                  className="h-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.65)] transition-all duration-75"
                  style={{ width: `${Math.min(100, micVolume * 2)}%` }}
                ></div>
              </div>
            </div>

            <span className="text-white/40 text-[12px]">|</span>

            {/* Loopback Level */}
            <div className="flex items-center gap-1.5">
              <span className="font-label-sm text-[11px] font-bold text-[#FFD2DE]">Them</span>
              <div className="w-12 h-2 bg-white/15 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#FF4D80] shadow-[0_0_8px_rgba(255,77,128,0.7)] transition-all duration-75"
                  style={{ width: `${Math.min(100, Math.max(tabVolume, remoteThemVolume) * 2)}%` }}
                ></div>
              </div>
            </div>
          </div>

          {(activeMeetLink || meetingMeetLink || selectedCalendarEvent?.meet_link) && (
            <a
              href={activeMeetLink || meetingMeetLink || selectedCalendarEvent?.meet_link || '#'}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-full btn-glass-light font-label-md text-[13px] font-semibold"
            >
              <span className="material-symbols-outlined text-[18px] text-emerald-600">videocam</span>
              <span>Open Meet</span>
            </a>
          )}

          <button
            onClick={handleEndMeeting}
            disabled={isEnding}
            className="flex items-center gap-2 px-6 py-2.5 rounded-full btn-glass-danger font-label-md text-[13px] font-bold disabled:opacity-75"
          >
            <span className="material-symbols-outlined text-[18px]">call_end</span>
            <span>{isEnding ? 'Finalizing Notes...' : 'End Meeting'}</span>
          </button>
        </div>
      </div>

      {/* Warning Banner when browser is recording Mic only without Meet Tab Audio */}
      {isBrowserCapturing && !isTabAudioConnected && (
        <div className="rounded-2xl bg-amber-50 border border-amber-200 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="material-symbols-outlined text-amber-600 text-[22px] mt-0.5">volume_off</span>
            <div>
              <p className="font-headline-md text-[14px] text-amber-950 font-bold">
                Other speaker audio ("Them") is not connected
              </p>
              <p className="font-body-sm text-[12px] text-amber-800">
                {tabAudioMessage ||
                  'Click "Share Meet Tab Audio", choose your Google Meet browser tab, and turn ON "Also share tab audio".'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={connectTabAudio}
            className="px-4 py-2 rounded-full bg-amber-600 text-white font-label-md text-[12px] font-bold shadow-sm hover:bg-amber-700 transition-colors flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-[16px]">present_to_all</span>
            <span>Share Meet Tab Audio</span>
          </button>
        </div>
      )}

      {/* Centerpiece Dual Pane Transcript */}
      <div className="w-full">
        <DualPaneTranscript
          segments={segments}
          activeSpeaker={activeSpeaker}
          searchQuery={searchQuery}
          isRecording={status === 'recording'}
        />
      </div>
    </div>
  );
};
