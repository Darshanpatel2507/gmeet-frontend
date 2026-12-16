import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';

interface SidebarProps {
  isCapturing?: boolean;
  activeMeetingId?: string | null;
}

export const Sidebar: React.FC<SidebarProps> = ({ isCapturing = false, activeMeetingId = null }) => {
  const location = useLocation();

  const livePath = activeMeetingId ? `/dashboard/live/${activeMeetingId}` : '/dashboard/live';

  const navItems = [
    { path: livePath, matchPrefix: '/dashboard/live', label: 'Live Meeting', icon: 'mic' },
    { path: '/dashboard/overview', label: 'Overview', icon: 'dashboard' },
    { path: '/dashboard/meetings', label: 'All Meetings', icon: 'history_edu' },
    { path: '/dashboard/action-items', label: 'Action Items', icon: 'task_alt' },
    { path: '/dashboard/calendar', label: 'Calendar', icon: 'calendar_today' },
    { path: '/dashboard/analytics', label: 'Analytics', icon: 'query_stats' },
    { path: '/dashboard/workspace', label: 'Workspace', icon: 'group' },
  ];

  return (
    <aside className="fixed left-4 top-4 bottom-4 w-60 rounded-3xl glass-sidebar z-50 flex flex-col overflow-hidden">
      {/* Brand Header */}
      <div className="h-16 px-5 flex items-center gap-3">
        <div className="w-8 h-8 rounded-xl btn-glass-primary flex items-center justify-center">
          <span className="material-symbols-outlined text-[18px]">auto_awesome</span>
        </div>
        <span className="font-headline-md text-[17px] text-navy-dark font-bold tracking-tight">Meeting Notetaker</span>
      </div>

      {/* Botless Capture Status Badge */}
      <div className="px-4 pb-2">
        <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full btn-glass-orchid font-label-sm text-[11px] font-semibold">
          <span className={`w-2 h-2 rounded-full ${isCapturing ? 'bg-[#FF6B8B] animate-pulse' : 'bg-white/75'}`}></span>
          <span>{isCapturing ? 'Botless Capture Active' : 'Capture Idle'}</span>
        </div>
      </div>

      {/* Navigation List */}
      <nav className="flex-1 px-3 py-3 space-y-1.5 overflow-y-auto">
        {navItems.map((item) => {
          const isActive = item.matchPrefix
            ? location.pathname.startsWith(item.matchPrefix)
            : location.pathname === item.path ||
              (item.path === '/dashboard/overview' && location.pathname === '/dashboard');
          return (
            <NavLink
              key={item.label}
              to={item.path}
              className={`flex items-center justify-between px-4 py-2.5 rounded-2xl transition-all text-body-md font-medium ${
                isActive
                  ? 'glass-nav-active font-bold'
                  : 'text-white/80 hover:bg-white/15 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3">
                <span className="material-symbols-outlined text-[20px]">{item.icon}</span>
                <span>{item.label}</span>
              </span>
              {item.matchPrefix === '/dashboard/live' && isCapturing && (
                <span className="w-2 h-2 rounded-full bg-error animate-pulse" title="Live stream active"></span>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Settings at bottom */}
      <div className="p-3 border-t border-white/15">
        <NavLink
          to="/dashboard/settings"
          className={({ isActive }) =>
            `flex items-center gap-3 px-4 py-2.5 rounded-2xl transition-all text-body-md font-medium ${
              isActive
                ? 'glass-nav-active font-bold'
                : 'text-white/80 hover:bg-white/15 hover:text-white'
            }`
          }
        >
          <span className="material-symbols-outlined text-[20px]">settings</span>
          <span>Settings</span>
        </NavLink>
      </div>
    </aside>
  );
};
