import React from 'react';
import { UserProfile, useAuth } from '../../hooks/useAuth';

interface SettingsProps {
  user: UserProfile | null;
}

export const SettingsPage: React.FC<SettingsProps> = ({ user }) => {
  const { signOut, connectGoogleCalendar } = useAuth();

  return (
    <div className="flex flex-col w-full min-w-0 pb-16 space-y-6">
      <div>
        <h1 className="font-headline-xl text-headline-xl text-navy-dark tracking-tight">Settings</h1>
        <p className="font-body-md text-on-surface-variant text-[14px]">
          Audio capture settings, Google integrations, and botless configuration
        </p>
      </div>

      <div className="max-w-3xl space-y-6">
        {/* Account Details */}
        <div className="p-6 rounded-2xl glass-card space-y-4">
          <h3 className="font-headline-md text-navy-dark font-bold">Account Profile</h3>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full btn-glass-primary flex items-center justify-center font-bold text-[18px]">
                {user?.full_name ? user.full_name[0] : 'U'}
              </div>
              <div>
                <p className="font-headline-md text-[15px] text-navy-dark font-bold">{user?.full_name || 'Sarah'}</p>
                <p className="font-body-sm text-outline">{user?.email || 'sarah@example.com'}</p>
              </div>
            </div>
            <button
              onClick={signOut}
              className="px-4 py-2 rounded-full btn-glass-light border-error/40 text-error font-label-md text-[12px] font-bold hover:bg-error-container/40"
            >
              Sign Out
            </button>
          </div>
        </div>

        {/* Audio Engine Configuration */}
        <div className="p-6 rounded-2xl glass-card space-y-4">
          <h3 className="font-headline-md text-navy-dark font-bold">Windows Desktop Capture Engine</h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 rounded-xl bg-white/10 border border-white/20">
              <div>
                <p className="font-headline-md text-[14px] text-navy-dark font-bold">Microphone Input (You)</p>
                <p className="font-body-sm text-outline text-[12px]">WASAPI Direct Capture • 16kHz 16-bit Mono</p>
              </div>
              <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 font-label-sm text-[11px] font-bold">
                Connected
              </span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-white/10 border border-white/20">
              <div>
                <p className="font-headline-md text-[14px] text-navy-dark font-bold">System Loopback Audio (Them)</p>
                <p className="font-body-sm text-outline text-[12px]">WASAPI Speaker Loopback • 16kHz 16-bit Mono</p>
              </div>
              <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 font-label-sm text-[11px] font-bold">
                Connected
              </span>
            </div>
          </div>
        </div>

        {/* Integrations */}
        <div className="p-6 rounded-2xl glass-card space-y-4">
          <h3 className="font-headline-md text-navy-dark font-bold">Connected Integrations</h3>
          <div className="flex items-center justify-between p-3 rounded-xl bg-white/10 border border-white/20">
            <div className="flex items-center gap-3">
              <span className="material-symbols-outlined text-[24px] text-primary">calendar_month</span>
              <div>
                <p className="font-headline-md text-[14px] text-navy-dark font-bold">Google Calendar</p>
                <p className="font-body-sm text-outline text-[12px]">Auto-sync upcoming Google Meet events</p>
              </div>
            </div>
            <button
              onClick={() => connectGoogleCalendar()}
              className="px-4 py-1.5 rounded-full btn-glass-primary font-label-sm text-[12px] font-bold"
            >
              {user?.google_calendar_connected ? 'Reconnect' : 'Connect'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
