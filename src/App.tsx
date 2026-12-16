import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useAuth } from './hooks/useAuth';
import { LandingPage } from './routes/landing';
import { LoginModal } from './routes/login-modal';
import { Sidebar } from './components/layout/Sidebar';
import { TopBar } from './components/layout/TopBar';
import { DashboardBackground } from './components/layout/DashboardBackground';
import { LiveSessionProvider, useLiveSession } from './context/LiveSessionContext';
import { OverviewPage } from './routes/dashboard/overview';
import { LiveMeetingPage } from './routes/dashboard/live-meeting';
import { AllMeetingsPage } from './routes/dashboard/all-meetings';
import { MeetingDetailPage } from './routes/dashboard/meeting-detail';
import { ActionItemsPage } from './routes/dashboard/action-items';
import { CalendarPage } from './routes/dashboard/calendar';
import { AnalyticsPage } from './routes/dashboard/analytics';
import { WorkspacePage } from './routes/dashboard/workspace';
import { SettingsPage } from './routes/dashboard/settings';

const queryClient = new QueryClient();

// Dashboard Shell Layout
const DashboardShell: React.FC<{ user: ReturnType<typeof useAuth>['user']; signOut: () => void }> = ({
  user,
  signOut,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const { isLiveActive, activeMeetingId } = useLiveSession();

  return (
    <div className="min-h-screen dashboard-mesh-bg text-on-surface flex relative overflow-x-clip">
      {/* Live WebGL NeatGradient Background */}
      <DashboardBackground />

      {/* Persistent Floating Glass Sidebar */}
      <Sidebar isCapturing={isLiveActive} activeMeetingId={activeMeetingId} />

      {/* Main Content Area */}
      <div className="relative z-10 pl-[17rem] flex-1 flex flex-col min-w-0">
        <TopBar
          user={user}
          onSignOut={signOut}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
        />
        <main className="relative pt-24 px-6 md:px-8 pb-12 flex-1 overflow-x-clip bg-transparent">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

const DashboardLayout: React.FC<{
  user: ReturnType<typeof useAuth>['user'];
  loading: boolean;
  signOut: () => void;
}> = ({ user, loading, signOut }) => {
  if (loading) {
    return (
      <div className="min-h-screen dashboard-mesh-bg relative flex items-center justify-center">
        <DashboardBackground />
        <div className="relative z-10 w-10 h-10 border-4 border-primary-container border-t-primary rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <LiveSessionProvider userId={user.id}>
      <DashboardShell user={user} signOut={signOut} />
    </LiveSessionProvider>
  );
};

export function App() {
  const { user, loading, signOut } = useAuth();

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          {/* Public Landing & Login */}
          <Route path="/" element={<LandingPage user={user} onSignOut={signOut} />} />
          <Route
            path="/login"
            element={<LandingPage initialShowLogin={true} user={user} onSignOut={signOut} />}
          />

          {/* Protected / Dashboard Workspace */}
          <Route path="/dashboard" element={<DashboardLayout user={user} loading={loading} signOut={signOut} />}>
            <Route index element={<OverviewPage user={user} />} />
            <Route path="overview" element={<OverviewPage user={user} />} />
            <Route path="live" element={<LiveMeetingPage userId={user?.id} />} />
            <Route path="live/:meetingId" element={<LiveMeetingPage userId={user?.id} />} />
            <Route path="meetings" element={<AllMeetingsPage user={user} />} />
            <Route path="meetings/:meetingId" element={<MeetingDetailPage />} />
            <Route path="action-items" element={<ActionItemsPage user={user} />} />
            <Route path="calendar" element={<CalendarPage user={user} />} />
            <Route path="analytics" element={<AnalyticsPage />} />
            <Route path="workspace" element={<WorkspacePage user={user} />} />
            <Route path="settings" element={<SettingsPage user={user} />} />
          </Route>

          {/* Catch-all redirect */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
