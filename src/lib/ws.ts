export function getBackendApiUrl(): string {
  const configured = import.meta.env.VITE_BACKEND_URL;
  if (configured) {
    return String(configured).replace(/\/+$/, '');
  }
  if (typeof window !== 'undefined') {
    if (window.location.port === '5173' || window.location.hostname === 'localhost') {
      return 'http://localhost:8000';
    }
    return window.location.origin;
  }
  return 'http://localhost:8000';
}

export function getBackendWsUrl(): string {
  const configured = import.meta.env.VITE_WS_URL;
  if (configured) {
    return String(configured).replace(/\/+$/, '');
  }
  const apiUrl = getBackendApiUrl();
  return apiUrl.replace(/^https:\/\//, 'wss://').replace(/^http:\/\//, 'ws://');
}

export function getLiveMeetingWsUrl(meetingId: string, token?: string | null): string {
  const base = `${getBackendWsUrl()}/ws/live/${encodeURIComponent(meetingId)}`;
  return token ? `${base}?token=${encodeURIComponent(token)}` : base;
}

export function getAgentIngestWsUrl(meetingId: string, token?: string | null): string {
  const base = `${getBackendWsUrl()}/ws/agent/${encodeURIComponent(meetingId)}`;
  return token ? `${base}?token=${encodeURIComponent(token)}` : base;
}
