import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { CalendarEvent, CreateCalendarEventInput } from '../../hooks/useCalendar';

interface ScheduleMeetingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (input: CreateCalendarEventInput) => Promise<CalendarEvent>;
  onCreated?: (event: CalendarEvent) => void;
}

function getTodayDateInput(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getDefaultStartTime(): string {
  const now = new Date();
  now.setMinutes(now.getMinutes() < 30 ? 30 : 60, 0, 0);
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

function addMinutesToTime(timeStr: string, minutes: number): string {
  const [hStr, mStr] = timeStr.split(':');
  const total = (Number(hStr) || 0) * 60 + (Number(mStr) || 0) + minutes;
  const clamped = Math.min(total, 23 * 60 + 59);
  const hh = String(Math.floor(clamped / 60)).padStart(2, '0');
  const mm = String(clamped % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

export const ScheduleMeetingModal: React.FC<ScheduleMeetingModalProps> = ({
  isOpen,
  onClose,
  onCreate,
  onCreated,
}) => {
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(getTodayDateInput);
  const [startTime, setStartTime] = useState(getDefaultStartTime);
  const [endTime, setEndTime] = useState(() => addMinutesToTime(getDefaultStartTime(), 30));
  const [attendeesInput, setAttendeesInput] = useState('');
  const [syncToGoogle, setSyncToGoogle] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      const defaultStart = getDefaultStartTime();
      setDate(getTodayDateInput());
      setStartTime(defaultStart);
      setEndTime(addMinutesToTime(defaultStart, 30));
      setTitle('');
      setAttendeesInput('');
      setSyncToGoogle(true);
      setError(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleDurationPreset = (minutes: number) => {
    setEndTime(addMinutesToTime(startTime, minutes));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError('Please enter a meeting title.');
      return;
    }

    const startDate = new Date(`${date}T${startTime}:00`);
    const endDate = new Date(`${date}T${endTime}:00`);

    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
      setError('Please choose a valid date and time.');
      return;
    }

    if (endDate <= startDate) {
      setError('End time must be after start time.');
      return;
    }

    const parsedAttendees = attendeesInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((email) => ({
        email,
        name: email.includes('@') ? email.split('@')[0] : email,
        response_status: 'accepted',
      }));

    setIsSaving(true);
    try {
      const created = await onCreate({
        title: title.trim(),
        start_time: startDate.toISOString(),
        end_time: endDate.toISOString(),
        attendees: parsedAttendees,
        sync_to_google: syncToGoogle,
        auto_generate_meet: syncToGoogle,
      });
      onCreated?.(created);
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to schedule meeting.');
    } finally {
      setIsSaving(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[100] !m-0 flex items-center justify-center bg-navy-dark/40 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-3xl glass-modal p-7 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-primary-fixed/60 text-primary flex items-center justify-center">
              <span className="material-symbols-outlined text-[24px]">event_available</span>
            </div>
            <div>
              <h2 className="font-headline-lg text-[20px] text-navy-dark font-bold">Schedule Meeting</h2>
              <p className="font-body-sm text-outline text-[13px]">
                Add a call to your calendar for instant botless recording
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full btn-glass-light text-outline hover:text-navy-dark flex items-center justify-center"
            aria-label="Close modal"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block font-label-sm text-[12px] font-bold text-navy-dark mb-1.5">
              Meeting Title *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Weekly Product Sync"
              required
              autoFocus
              className="w-full px-4 py-2.5 rounded-2xl bg-surface-container-low border border-outline-variant/40 text-navy-dark font-body-md text-[14px] focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary-container/30"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-label-sm text-[12px] font-bold text-navy-dark mb-1.5">
                Date *
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-2xl bg-surface-container-low border border-outline-variant/40 text-navy-dark font-body-md text-[13px] focus:outline-none focus:border-primary"
              />
            </div>

            <div>
              <label className="block font-label-sm text-[12px] font-bold text-navy-dark mb-1.5">
                Start Time *
              </label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-2xl bg-surface-container-low border border-outline-variant/40 text-navy-dark font-body-md text-[13px] focus:outline-none focus:border-primary"
              />
            </div>

            <div>
              <label className="block font-label-sm text-[12px] font-bold text-navy-dark mb-1.5">
                End Time *
              </label>
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-2xl bg-surface-container-low border border-outline-variant/40 text-navy-dark font-body-md text-[13px] focus:outline-none focus:border-primary"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-label-sm text-[11px] text-outline font-semibold">Quick duration:</span>
            {[15, 30, 45, 60].map((mins) => (
              <button
                key={mins}
                type="button"
                onClick={() => handleDurationPreset(mins)}
                className="px-3 py-1 rounded-full bg-surface-container-low hover:bg-primary-fixed/50 text-navy-dark font-label-sm text-[11px] font-semibold transition-colors"
              >
                {mins} min
              </button>
            ))}
          </div>

          <label className="flex items-start gap-3 p-3.5 rounded-2xl bg-primary-fixed/25 border border-primary-container/30 cursor-pointer">
            <input
              type="checkbox"
              checked={syncToGoogle}
              onChange={(e) => setSyncToGoogle(e.target.checked)}
              className="mt-0.5 w-4 h-4 accent-primary rounded"
            />
            <div>
              <p className="font-label-sm text-[13px] font-bold text-navy-dark">
                Add to Google Calendar & auto-generate Google Meet link
              </p>
              <p className="font-body-sm text-[11px] text-outline mt-0.5">
                Creates the event on your primary Google Calendar and generates a real Meet room automatically.
              </p>
            </div>
          </label>

          <div>
            <label className="block font-label-sm text-[12px] font-bold text-navy-dark mb-1.5">
              Attendees (optional, comma-separated emails)
            </label>
            <input
              type="text"
              value={attendeesInput}
              onChange={(e) => setAttendeesInput(e.target.value)}
              placeholder="alex@company.com, sam@company.com"
              className="w-full px-4 py-2.5 rounded-2xl bg-surface-container-low border border-outline-variant/40 text-navy-dark font-body-md text-[14px] focus:outline-none focus:border-primary"
            />
          </div>

          {error && (
            <div className="px-4 py-2.5 rounded-2xl bg-error-container text-on-error-container font-body-sm text-[13px] font-medium">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-full btn-glass-light font-label-md text-[13px] font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-6 py-2.5 rounded-full btn-glass-primary font-label-md text-[13px] font-bold disabled:opacity-60 flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[18px]">add_circle</span>
              <span>{isSaving ? 'Saving...' : 'Add to Calendar'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};
