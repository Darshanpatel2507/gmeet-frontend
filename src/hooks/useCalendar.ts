import { useCallback, useEffect, useRef, useState } from 'react';
import { apiFetch } from '../lib/api';

const lastAutoSyncByUser = new Map<string, number>();
const ROUTE_SYNC_COOLDOWN_MS = 15_000;
const FOCUS_SYNC_COOLDOWN_MS = 3_000;

export interface CalendarEvent {
  id: string;
  user_id: string;
  google_event_id?: string;
  title: string;
  start_time: string;
  end_time: string;
  meet_link?: string;
  attendees: Array<{ email: string; name?: string; response_status?: string }>;
  status?: string;
  created_at?: string;
  is_completed?: boolean;
  completed_meeting_id?: string | null;
}

export interface CreateCalendarEventInput {
  title: string;
  start_time: string;
  end_time: string;
  meet_link?: string;
  attendees?: Array<{ email: string; name?: string; response_status?: string }>;
  auto_generate_meet?: boolean;
  sync_to_google?: boolean;
}

export function useCalendar(userId: string | undefined) {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchEvents = useCallback(async () => {
    if (!userId) {
      setEvents([]);
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      const data = await apiFetch<{ events: CalendarEvent[] }>('/api/calendar/events');
      setEvents(data.events || []);
    } catch (err: any) {
      console.error('Failed to fetch calendar events:', err);
      setError(err.message || 'Failed to fetch events');
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

  const isSyncInFlightRef = useRef(false);

  const runCalendarSync = useCallback(
    async (silent: boolean) => {
      if (!userId || isSyncInFlightRef.current) return;
      isSyncInFlightRef.current = true;
      try {
        if (!silent) {
          setIsSyncing(true);
          setError(null);
        }
        await apiFetch('/api/calendar/sync', { method: 'POST' });
        lastAutoSyncByUser.set(userId, Date.now());
        await fetchEvents();
      } catch (err: any) {
        if (!silent) {
          console.error('Calendar sync error:', err);
          setError(err.message);
        }
      } finally {
        isSyncInFlightRef.current = false;
        if (!silent) {
          setIsSyncing(false);
        }
      }
    },
    [userId, fetchEvents]
  );

  const syncCalendar = useCallback(async () => {
    await runCalendarSync(false);
  }, [runCalendarSync]);

  const createEvent = async (input: CreateCalendarEventInput): Promise<CalendarEvent> => {
    if (!userId) {
      throw new Error('Please sign in to add a meeting to your calendar.');
    }

    setError(null);
    const data = await apiFetch<{ event: CalendarEvent }>('/api/calendar/events', {
      method: 'POST',
      body: JSON.stringify({
        user_id: userId,
        title: input.title,
        start_time: input.start_time,
        end_time: input.end_time,
        meet_link: input.meet_link || null,
        attendees: input.attendees || [],
        auto_generate_meet: input.auto_generate_meet ?? true,
        sync_to_google: input.sync_to_google ?? true,
      }),
    });
    await fetchEvents();
    return data.event;
  };

  const deleteEvent = async (eventId: string) => {
    if (!userId) return;
    setError(null);
    await apiFetch(`/api/calendar/events/${encodeURIComponent(eventId)}`, {
      method: 'DELETE',
    });
    await fetchEvents();
  };

  useEffect(() => {
    fetchEvents();

    if (!userId) return;

    const lastSyncedAt = lastAutoSyncByUser.get(userId) ?? 0;
    if (Date.now() - lastSyncedAt >= ROUTE_SYNC_COOLDOWN_MS) {
      runCalendarSync(true);
    }

    const handleResumeSync = () => {
      if (document.visibilityState && document.visibilityState !== 'visible') return;
      const last = lastAutoSyncByUser.get(userId) ?? 0;
      if (Date.now() - last >= FOCUS_SYNC_COOLDOWN_MS) {
        runCalendarSync(true);
      }
    };

    window.addEventListener('focus', handleResumeSync);
    document.addEventListener('visibilitychange', handleResumeSync);

    return () => {
      window.removeEventListener('focus', handleResumeSync);
      document.removeEventListener('visibilitychange', handleResumeSync);
    };
  }, [userId, fetchEvents, runCalendarSync]);

  return {
    events,
    isLoading,
    isSyncing,
    error,
    syncCalendar,
    createEvent,
    deleteEvent,
    refetch: fetchEvents,
  };
}
