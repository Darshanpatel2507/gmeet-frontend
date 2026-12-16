import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserProfile } from '../../hooks/useAuth';
import { apiFetch } from '../../lib/api';

interface TopBarProps {
  user: UserProfile | null;
  onSignOut?: () => void;
  searchQuery?: string;
  onSearchChange?: (q: string) => void;
}

interface SearchResultItem {
  id: string;
  category: 'Meeting' | 'Transcript' | 'Note' | 'Action Item' | 'Calendar' | 'Page';
  title: string;
  subtitle?: string;
  icon: string;
  path: string;
}

const QUICK_PAGES: { title: string; subtitle: string; icon: string; path: string; keywords: string }[] = [
  { title: 'Overview', subtitle: 'Executive summary & upcoming calls', icon: 'dashboard', path: '/dashboard/overview', keywords: 'home overview dashboard stats' },
  { title: 'Live Meeting', subtitle: 'Start or monitor botless dual recording', icon: 'mic', path: '/dashboard/live', keywords: 'live record mic stream meeting' },
  { title: 'All Meetings', subtitle: 'History of completed calls & transcripts', icon: 'history_edu', path: '/dashboard/meetings', keywords: 'meetings history transcripts recordings' },
  { title: 'Action Items', subtitle: 'Tasks extracted from meetings', icon: 'task_alt', path: '/dashboard/action-items', keywords: 'action items tasks todo' },
  { title: 'Calendar Schedule', subtitle: 'Google Calendar sync & schedule', icon: 'calendar_today', path: '/dashboard/calendar', keywords: 'calendar schedule google meet events' },
  { title: 'Meeting Analytics', subtitle: 'Talk vs listen ratio & weekly hours', icon: 'query_stats', path: '/dashboard/analytics', keywords: 'analytics stats ratio chart' },
  { title: 'Team Workspace', subtitle: 'Invite teammates via email & manage roles', icon: 'group', path: '/dashboard/workspace', keywords: 'workspace team members invite' },
  { title: 'Settings', subtitle: 'Profile, WASAPI audio & Google integration', icon: 'settings', path: '/dashboard/settings', keywords: 'settings account integrations audio' },
];

export const TopBar: React.FC<TopBarProps> = ({ user, onSignOut, searchQuery = '', onSearchChange }) => {
  const navigate = useNavigate();
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [results, setResults] = useState<SearchResultItem[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);

  const searchContainerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Global Cmd/Ctrl + K shortcut
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
        setIsSearchOpen(true);
      } else if (e.key === 'Escape') {
        setIsSearchOpen(false);
        setShowProfileMenu(false);
        inputRef.current?.blur();
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setIsSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Debounced live search across RDS tables (via FastAPI) & quick navigation
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setResults([]);
      setIsSearching(false);
      setActiveIndex(0);
      return;
    }

    let cancelled = false;
    setIsSearching(true);

    const timer = setTimeout(async () => {
      const qLower = trimmed.toLowerCase();
      const collected: SearchResultItem[] = [];

      try {
        const data = await apiFetch<{
          meetings: any[];
          calendar_events: any[];
          transcript_segments: any[];
          notes: any[];
          action_items: any[];
        }>(`/api/search?q=${encodeURIComponent(trimmed)}`);

        if (cancelled) return;

        (data.meetings || []).forEach((m: any) => {
          collected.push({
            id: `meeting-${m.id}`,
            category: 'Meeting',
            title: m.title || 'Untitled Meeting',
            subtitle: `${(m.status || 'complete').toUpperCase()} • ${new Date(m.started_at || m.created_at).toLocaleDateString()}`,
            icon: 'history_edu',
            path: m.status === 'recording' ? `/dashboard/live/${m.id}` : `/dashboard/meetings/${m.id}`,
          });
        });

        (data.transcript_segments || []).forEach((seg: any) => {
          const speakerLabel = seg.speaker === 'you' ? 'You' : 'Them';
          collected.push({
            id: `seg-${seg.id}`,
            category: 'Transcript',
            title: seg.text,
            subtitle: `${speakerLabel} • ${seg.meetings?.title || 'Meeting Transcript'}`,
            icon: 'subtitles',
            path: `/dashboard/meetings/${seg.meeting_id}`,
          });
        });

        (data.notes || []).forEach((n: any) => {
          collected.push({
            id: `note-${n.id}`,
            category: 'Note',
            title: n.meetings?.title || 'Meeting Summary',
            subtitle: n.summary,
            icon: 'description',
            path: `/dashboard/meetings/${n.meeting_id}`,
          });
        });

        (data.action_items || []).forEach((ai: any) => {
          collected.push({
            id: `ai-${ai.id}`,
            category: 'Action Item',
            title: ai.description,
            subtitle: `${(ai.status || 'open').toUpperCase()} • ${ai.meetings?.title || 'Task'}`,
            icon: 'task_alt',
            path: '/dashboard/action-items',
          });
        });

        (data.calendar_events || []).forEach((ev: any) => {
          collected.push({
            id: `cal-${ev.id}`,
            category: 'Calendar',
            title: ev.title || 'Scheduled Call',
            subtitle: new Date(ev.start_time).toLocaleString([], {
              month: 'short',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            }),
            icon: 'calendar_today',
            path: '/dashboard/calendar',
          });
        });
      } catch (err) {
        console.error('Search error:', err);
      }

      // Add matching quick pages
      QUICK_PAGES.forEach((p) => {
        if (
          p.title.toLowerCase().includes(qLower) ||
          p.subtitle.toLowerCase().includes(qLower) ||
          p.keywords.includes(qLower)
        ) {
          collected.push({
            id: `page-${p.path}`,
            category: 'Page',
            title: p.title,
            subtitle: p.subtitle,
            icon: p.icon,
            path: p.path,
          });
        }
      });

      if (!cancelled) {
        setResults(collected);
        setActiveIndex(0);
        setIsSearching(false);
      }
    }, 180);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchQuery, user?.id]);

  const handleSelectResult = (item: SearchResultItem) => {
    setIsSearchOpen(false);
    onSearchChange?.('');
    navigate(item.path);
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isSearchOpen && (e.key === 'ArrowDown' || e.key === 'Enter')) {
      setIsSearchOpen(true);
      return;
    }
    if (results.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % results.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + results.length) % results.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = results[activeIndex] || results[0];
      if (target) handleSelectResult(target);
    }
  };

  const displayList: SearchResultItem[] = searchQuery.trim()
    ? results
    : QUICK_PAGES.slice(0, 5).map((p) => ({
        id: `quick-${p.path}`,
        category: 'Page',
        title: p.title,
        subtitle: p.subtitle,
        icon: p.icon,
        path: p.path,
      }));

  return (
    <header className="fixed top-4 left-[17rem] right-6 h-14 rounded-2xl glass-topbar z-40 px-5 flex items-center justify-between">
      {/* Left Search Bar */}
      <div className="flex items-center gap-3">
        <div ref={searchContainerRef} className="relative w-72 md:w-96">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-white/75 text-[18px] pointer-events-none">
            search
          </span>
          <input
            ref={inputRef}
            value={searchQuery}
            onFocus={() => setIsSearchOpen(true)}
            onChange={(e) => {
              onSearchChange?.(e.target.value);
              setIsSearchOpen(true);
            }}
            onKeyDown={handleInputKeyDown}
            className="w-full glass-input text-body-sm pl-9 pr-9 py-1.5 rounded-full outline-none"
            placeholder="Search transcripts, notes, tags... (⌘K)"
            type="text"
            aria-label="Search transcripts, notes, action items, and pages"
          />

          {isSearching ? (
            <span className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : searchQuery ? (
            <button
              type="button"
              onClick={() => {
                onSearchChange?.('');
                inputRef.current?.focus();
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full text-white/75 hover:text-white hover:bg-white/15 flex items-center justify-center transition-colors"
              aria-label="Clear search"
            >
              <span className="material-symbols-outlined text-[15px]">close</span>
            </button>
          ) : null}

          {/* Search Results Dropdown */}
          {isSearchOpen && (
            <div className="absolute left-0 right-0 mt-2.5 w-full md:w-[460px] glass-modal rounded-2xl overflow-hidden z-50 animate-in fade-in slide-in-from-top-2">
              <div className="px-4 py-2 border-b border-outline-variant/20 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-outline">
                <span>
                  {searchQuery.trim()
                    ? isSearching
                      ? 'Searching...'
                      : `${results.length} Result${results.length === 1 ? '' : 's'}`
                    : 'Quick Jump'}
                </span>
                <span className="text-[10px] font-medium normal-case">↑↓ navigate • Enter open • Esc close</span>
              </div>

              <div className="max-h-80 overflow-y-auto divide-y divide-outline-variant/15">
                {searchQuery.trim() && !isSearching && results.length === 0 ? (
                  <div className="px-5 py-6 text-center space-y-1">
                    <p className="font-headline-md text-[14px] text-navy-dark font-bold">
                      No matches for &ldquo;{searchQuery}&rdquo;
                    </p>
                    <p className="font-body-sm text-[12px] text-outline">
                      Try searching a meeting title, spoken transcript phrase, note, or action item.
                    </p>
                  </div>
                ) : (
                  displayList.map((item, idx) => {
                    const isActive = idx === activeIndex;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => handleSelectResult(item)}
                        className={`w-full px-4 py-2.5 flex items-start gap-3 text-left transition-colors ${
                          isActive ? 'bg-[#E4EAF1]/75' : 'hover:bg-surface-container-low/60'
                        }`}
                      >
                        <div className="w-8 h-8 rounded-xl bg-[#26415E]/10 text-[#26415E] flex items-center justify-center shrink-0 mt-0.5">
                          <span className="material-symbols-outlined text-[18px]">{item.icon}</span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <p className="font-headline-md text-[13px] font-bold text-navy-dark truncate">
                              {item.title}
                            </p>
                            <span className="px-2 py-0.5 rounded-full bg-secondary-fixed text-on-secondary-fixed text-[10px] font-bold shrink-0">
                              {item.category}
                            </span>
                          </div>
                          {item.subtitle && (
                            <p className="font-body-sm text-[12px] text-outline truncate mt-0.5">
                              {item.subtitle}
                            </p>
                          )}
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right Actions */}
      <div className="flex items-center gap-3">
        {/* Notifications */}
        <button className="relative w-9 h-9 rounded-full btn-glass-light flex items-center justify-center text-white">
          <span className="material-symbols-outlined text-[18px]">notifications</span>
          <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-[#FF2A5F] text-white rounded-full font-label-sm text-[10px] flex items-center justify-center font-bold shadow-sm">
            3
          </span>
        </button>

        {/* Help */}
        <button className="w-9 h-9 rounded-full btn-glass-light flex items-center justify-center text-white">
          <span className="material-symbols-outlined text-[18px]">help_outline</span>
        </button>

        {/* Profile Avatar & Menu */}
        <div className="relative">
          <button
            onClick={() => setShowProfileMenu(!showProfileMenu)}
            className="w-9 h-9 rounded-full btn-glass-primary flex items-center justify-center overflow-hidden border-2 border-white/80 hover:ring-2 hover:ring-white/40"
          >
            {user?.avatar_url ? (
              <img src={user.avatar_url} alt={user.full_name || 'User'} className="w-full h-full object-cover" />
            ) : (
              <span className="material-symbols-outlined text-[20px]">person</span>
            )}
          </button>

          {showProfileMenu && (
            <div className="absolute right-0 mt-2 w-56 glass-modal rounded-2xl py-2 z-50 animate-in fade-in slide-in-from-top-2">
              <div className="px-4 py-2 border-b border-outline-variant/20">
                <p className="font-label-md text-navy-dark font-bold truncate">{user?.full_name || 'User'}</p>
                <p className="font-body-sm text-outline text-[12px] truncate">{user?.email || 'user@example.com'}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowProfileMenu(false);
                  navigate('/dashboard/settings');
                }}
                className="w-full flex items-center gap-2 px-4 py-2 text-body-sm text-on-surface-variant hover:bg-surface-container-low transition-colors text-left"
              >
                <span className="material-symbols-outlined text-[18px]">settings</span>
                Settings
              </button>
              {onSignOut && (
                <button
                  onClick={onSignOut}
                  className="w-full flex items-center gap-2 px-4 py-2 text-body-sm text-error hover:bg-error-container/30 transition-colors text-left"
                >
                  <span className="material-symbols-outlined text-[18px]">logout</span>
                  Sign Out
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
