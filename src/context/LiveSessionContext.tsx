import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { apiFetch } from '../lib/api';
import { DualWebAudioRecorder } from '../lib/audioRecorder';
import { getBackendWsUrl } from '../lib/ws';

interface LiveSessionContextValue {
  activeMeetingId: string | null;
  activeMeetingTitle: string;
  activeMeetLink: string | null;
  isLiveActive: boolean;
  isBrowserCapturing: boolean;
  isTabAudioConnected: boolean;
  tabAudioMessage: string | null;
  isCheckingActive: boolean;
  micVolume: number;
  tabVolume: number;
  startBrowserCapture: (
    meetingId: string,
    title: string,
    captureTabAudio: boolean,
    meetLink?: string | null
  ) => Promise<void>;
  connectTabAudio: () => Promise<boolean>;
  stopBrowserCapture: () => void;
  markMeetingEnded: (meetingId?: string | null) => void;
  refreshActiveMeeting: () => Promise<string | null>;
}

const LiveSessionContext = createContext<LiveSessionContextValue | undefined>(undefined);

export const LiveSessionProvider: React.FC<{ userId?: string; children: React.ReactNode }> = ({
  userId,
  children,
}) => {
  const [activeMeetingId, setActiveMeetingId] = useState<string | null>(null);
  const [activeMeetingTitle, setActiveMeetingTitle] = useState<string>('');
  const [activeMeetLink, setActiveMeetLink] = useState<string | null>(null);
  const [isBrowserCapturing, setIsBrowserCapturing] = useState<boolean>(false);
  const [isTabAudioConnected, setIsTabAudioConnected] = useState<boolean>(false);
  const [tabAudioMessage, setTabAudioMessage] = useState<string | null>(null);
  const [isCheckingActive, setIsCheckingActive] = useState<boolean>(true);
  const [micVolume, setMicVolume] = useState<number>(0);
  const [tabVolume, setTabVolume] = useState<number>(0);

  const recorderRef = useRef<DualWebAudioRecorder | null>(null);
  const isBrowserCapturingRef = useRef<boolean>(false);

  useEffect(() => {
    isBrowserCapturingRef.current = isBrowserCapturing;
  }, [isBrowserCapturing]);

  const refreshActiveMeeting = useCallback(async (): Promise<string | null> => {
    if (isBrowserCapturingRef.current) {
      setIsCheckingActive(false);
      return activeMeetingId;
    }

    if (!userId) {
      setActiveMeetingId(null);
      setActiveMeetingTitle('');
      setActiveMeetLink(null);
      setIsCheckingActive(false);
      return null;
    }

    try {
      const data = await apiFetch<{ active?: boolean; meeting_id?: string; title?: string }>('/api/live/active');
      if (data.active && data.meeting_id) {
        setActiveMeetingId(data.meeting_id);
        setActiveMeetingTitle(data.title || 'Live Meeting');
        return data.meeting_id;
      }

      if (!isBrowserCapturingRef.current) {
        setActiveMeetingId(null);
        setActiveMeetingTitle('');
      }
      return null;
    } catch {
      // Backend unreachable; do not treat stale DB rows as actively recording
      if (!isBrowserCapturingRef.current) {
        setActiveMeetingId(null);
        setActiveMeetingTitle('');
      }
      return null;
    } finally {
      setIsCheckingActive(false);
    }
  }, [userId, activeMeetingId]);

  useEffect(() => {
    refreshActiveMeeting();
  }, [userId]);

  const startBrowserCapture = useCallback(
    async (meetingId: string, title: string, captureTabAudio: boolean, meetLink?: string | null) => {
      if (recorderRef.current) {
        recorderRef.current.stop();
        recorderRef.current = null;
      }

      const wsBase = getBackendWsUrl();
      const recorder = new DualWebAudioRecorder(wsBase, meetingId);
      recorder.onVolumeChange = (speaker, vol) => {
        if (speaker === 'you') setMicVolume(vol);
        else setTabVolume(vol);
      };
      recorder.onTabAudioStatusChange = (connected, message) => {
        setIsTabAudioConnected(connected);
        setTabAudioMessage(message || null);
      };

      await recorder.start(captureTabAudio);
      recorderRef.current = recorder;
      setIsBrowserCapturing(true);
      setActiveMeetingId(meetingId);
      setActiveMeetingTitle(title);
      if (meetLink) {
        setActiveMeetLink(meetLink);
      }
    },
    []
  );

  const connectTabAudio = useCallback(async (): Promise<boolean> => {
    if (!recorderRef.current) return false;
    return await recorderRef.current.attachTabAudio();
  }, []);

  const stopBrowserCapture = useCallback(() => {
    if (recorderRef.current) {
      recorderRef.current.stop();
      recorderRef.current = null;
    }
    setIsBrowserCapturing(false);
    setIsTabAudioConnected(false);
    setTabAudioMessage(null);
    setMicVolume(0);
    setTabVolume(0);
  }, []);

  const markMeetingEnded = useCallback(
    (meetingId?: string | null) => {
      stopBrowserCapture();
      setActiveMeetingId((prev) => (!meetingId || prev === meetingId ? null : prev));
      setActiveMeetingTitle('');
      setActiveMeetLink(null);
    },
    [stopBrowserCapture]
  );

  useEffect(() => {
    return () => {
      if (recorderRef.current) {
        recorderRef.current.stop();
        recorderRef.current = null;
      }
    };
  }, []);

  const isLiveActive = Boolean(activeMeetingId || isBrowserCapturing);

  return (
    <LiveSessionContext.Provider
      value={{
        activeMeetingId,
        activeMeetingTitle,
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
        stopBrowserCapture,
        markMeetingEnded,
        refreshActiveMeeting,
      }}
    >
      {children}
    </LiveSessionContext.Provider>
  );
};

export function useLiveSession(): LiveSessionContextValue {
  const ctx = useContext(LiveSessionContext);
  if (!ctx) {
    throw new Error('useLiveSession must be used within a LiveSessionProvider');
  }
  return ctx;
}
