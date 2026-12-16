import { useCallback, useEffect, useRef, useState } from 'react';
import { apiFetch, getAuthToken } from '../lib/api';
import { getLiveMeetingWsUrl } from '../lib/ws';

export interface TranscriptSegment {
  id?: string;
  speaker: 'you' | 'them';
  text: string;
  start_ts: number;
  end_ts: number;
  is_final?: boolean;
  timestamp?: string;
}

export function useLiveTranscript(meetingId: string | undefined) {
  const [segments, setSegments] = useState<TranscriptSegment[]>([]);
  const [activeSpeaker, setActiveSpeaker] = useState<'you' | 'them' | null>(null);
  const [status, setStatus] = useState<'scheduled' | 'recording' | 'processing' | 'complete'>('recording');
  const [isConnected, setIsConnected] = useState(false);
  const [duration, setDuration] = useState(0);
  const [themVolume, setThemVolume] = useState(0);

  const wsRef = useRef<WebSocket | null>(null);
  const timerRef = useRef<any>(null);

  useEffect(() => {
    if (status === 'recording') {
      timerRef.current = setInterval(() => {
        setDuration((prev) => prev + 1);
      }, 1000);
    } else {
      clearInterval(timerRef.current);
    }
    return () => clearInterval(timerRef.current);
  }, [status]);

  useEffect(() => {
    if (!meetingId) return;
    let cancelled = false;

    // 1. Load existing segments and meeting status via FastAPI
    apiFetch<{ meeting: any; transcripts: TranscriptSegment[] }>(`/api/meetings/${encodeURIComponent(meetingId)}`)
      .then((data) => {
        if (cancelled) return;
        if (data.transcripts?.length) {
          setSegments(data.transcripts);
        }
        if (data.meeting?.status) {
          setStatus(data.meeting.status);
        }
      })
      .catch((err) => {
        console.warn('Could not fetch initial meeting details:', err);
      });

    // 2. Connect to Live WebSocket
    (async () => {
      try {
        const token = await getAuthToken();
        if (cancelled) return;
        const wsUrl = getLiveMeetingWsUrl(meetingId, token);
        const ws = new WebSocket(wsUrl);
        wsRef.current = ws;

        ws.onopen = () => {
          setIsConnected(true);
        };

        ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);

            if (data.type === 'init') {
              if (data.history && data.history.length > 0) {
                setSegments(data.history);
              }
              if (data.status) setStatus(data.status);
            } else if (data.type === 'transcript_segment' || data.type === 'transcript_delta') {
              const newSeg: TranscriptSegment = {
                speaker: data.speaker,
                text: data.text,
                start_ts: data.start_ts,
                end_ts: data.end_ts,
                is_final: data.is_final,
                timestamp: data.timestamp,
              };

              setActiveSpeaker(data.speaker);

              setSegments((prev) => {
                if (
                  prev.length > 0 &&
                  !prev[prev.length - 1].is_final &&
                  prev[prev.length - 1].speaker === newSeg.speaker
                ) {
                  const updated = [...prev];
                  updated[updated.length - 1] = newSeg;
                  return updated;
                }
                return [...prev, newSeg];
              });

              setTimeout(() => {
                setActiveSpeaker(null);
              }, 2500);
            } else if (data.type === 'session_status') {
              if (data.status) setStatus(data.status);
            } else if (data.type === 'audio_level' && data.speaker === 'them') {
              setThemVolume(Number(data.volume) || 0);
            }
          } catch (e) {
            console.error('Error parsing WS message:', e);
          }
        };

        ws.onclose = () => {
          setIsConnected(false);
        };

        ws.onerror = (err) => {
          console.warn('Live WS error:', err);
        };
      } catch (e) {
        console.warn('Could not initialize WebSocket:', e);
      }
    })();

    return () => {
      cancelled = true;
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [meetingId]);

  const endMeeting = useCallback(() => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ action: 'end_meeting' }));
    }
    if (meetingId) {
      apiFetch(`/api/meetings/${encodeURIComponent(meetingId)}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: 'complete',
          ended_at: new Date().toISOString(),
        }),
      })
        .then(() => setStatus('complete'))
        .catch(() => {});
    }
  }, [meetingId]);

  return {
    segments,
    activeSpeaker,
    status,
    isConnected,
    duration,
    themVolume,
    endMeeting,
  };
}
