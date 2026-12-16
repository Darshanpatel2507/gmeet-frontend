import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { LoginModal } from './login-modal';
import { UserProfile } from '../hooks/useAuth';
import { DashboardBackground } from '../components/layout/DashboardBackground';

interface LandingPageProps {
  initialShowLogin?: boolean;
  user?: UserProfile | null;
  onSignOut?: () => void;
}

const WAVEFORM_HEIGHTS = [
  22, 38, 52, 30, 68, 84, 46, 62, 92, 54, 34, 72, 86, 48, 28, 60, 78, 42, 64, 90, 52, 36, 70, 56,
  30, 48, 76, 60, 38, 82, 94, 58, 42, 66, 48, 32, 62, 74, 40, 26,
];

export const LandingPage: React.FC<LandingPageProps> = ({
  initialShowLogin = false,
  user = null,
  onSignOut,
}) => {
  const navigate = useNavigate();
  const [showLogin, setShowLogin] = useState(initialShowLogin);

  useEffect(() => {
    document.documentElement.classList.add('landing-no-scrollbar');
    document.body.classList.add('landing-no-scrollbar');
    return () => {
      document.documentElement.classList.remove('landing-no-scrollbar');
      document.body.classList.remove('landing-no-scrollbar');
    };
  }, []);

  useEffect(() => {
    if (initialShowLogin && !user) {
      setShowLogin(true);
    }
  }, [initialShowLogin, user]);

  const handleOpenDashboard = () => {
    if (user) {
      navigate('/dashboard');
    } else {
      setShowLogin(true);
    }
  };

  return (
    <div className="font-body-md text-white antialiased min-h-screen flex flex-col relative bg-[#1C0209] overflow-x-clip">
      {/* Live WebGL Winter-Fog Background (same as Dashboard) */}
      <DashboardBackground />

      {/* Full-bleed Hero + Showcase + Features + Testimonial over live background */}
      <div className="relative z-10 w-full">
        {/* Navigation Header */}
        <header className="relative z-40 w-full pt-5 px-4 sm:px-6">
          <div className="h-16 max-w-5xl mx-auto px-5 sm:px-6 rounded-full glass-topbar flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-white/90 border border-white flex items-center justify-center text-[#1D030C] shadow-sm">
                <span className="material-symbols-outlined text-[18px]">auto_awesome</span>
              </div>
              <span className="font-headline-md text-[16px] text-white font-bold tracking-tight">
                Meeting Notetaker
              </span>
            </div>

            <nav className="hidden md:flex items-center gap-7 text-[13px] text-white/85 font-medium">
              <a className="hover:text-white transition-colors" href="#features">
                Features
              </a>
              <a className="hover:text-white transition-colors" href="#how-it-works">
                How it works
              </a>
              <a className="hover:text-white transition-colors" href="#pricing">
                Pricing
              </a>
              <a className="hover:text-white transition-colors flex items-center gap-1" href="#privacy">
                <span>Resources</span>
                <span className="material-symbols-outlined text-[15px]">expand_more</span>
              </a>
            </nav>

            <div className="flex items-center gap-2.5">
              {user ? (
                <button
                  onClick={onSignOut}
                  className="btn-glass-primary font-semibold text-[13px] px-5 py-2 rounded-full"
                >
                  Sign out
                </button>
              ) : (
                <>
                  <button
                    onClick={() => setShowLogin(true)}
                    className="hidden sm:inline-flex btn-glass-light text-[13px] px-4 py-2 rounded-full font-medium"
                  >
                    Log in
                  </button>
                  <button
                    onClick={() => setShowLogin(true)}
                    className="btn-glass-primary font-semibold text-[13px] px-5 py-2 rounded-full"
                  >
                    Try it free
                  </button>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Centered Hero Section */}
        <main className="relative z-10 w-full max-w-6xl mx-auto px-6 pt-10 pb-20">
          <div className="flex flex-col items-center text-center max-w-2xl mx-auto space-y-5">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.28)] text-[#FFE4EC]">
              <span className="material-symbols-outlined text-[15px] text-[#FFB0C6]">auto_awesome</span>
              <span className="font-label-sm text-[11px] uppercase tracking-wider font-bold">
                AI Meeting Assistant
              </span>
            </div>

            <h1 className="font-display-hero text-[42px] sm:text-[56px] leading-[1.08] tracking-tight text-white font-extrabold">
              Notes that{' '}
              <span className="relative inline-block">
                write themselves
                <svg
                  className="absolute left-0 -bottom-2 w-full h-3 text-[#FFB0C6]/85"
                  fill="none"
                  preserveAspectRatio="none"
                  viewBox="0 0 280 12"
                >
                  <path
                    d="M4 9C75 2 205 2 276 9"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeWidth="3.5"
                  />
                </svg>
              </span>
            </h1>

            <p className="font-body-lg text-[15px] sm:text-[16px] text-white/85 max-w-xl leading-relaxed">
              Botless recording that captures dual transcripts (you vs. them), turns them into structured notes, and
              auto-emails action items.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
              <button
                onClick={handleOpenDashboard}
                className="inline-flex items-center justify-center gap-2 px-7 py-3 rounded-full btn-glass-primary font-headline-md text-[14px] font-semibold"
              >
                <span>Try it free</span>
                <span className="material-symbols-outlined text-[17px]">arrow_forward</span>
              </button>

              <button
                onClick={handleOpenDashboard}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full btn-glass-orchid font-headline-md text-[14px] font-semibold"
              >
                <span className="material-symbols-outlined text-[18px]">play_circle</span>
                <span>Live Dashboard</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-6 pt-1 text-white/75 text-[12px]">
              <div className="flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[15px] text-white/85">check_circle</span>
                <span>No credit card required</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[15px] text-white/85">check_circle</span>
                <span>Setup in 60 seconds</span>
              </div>
            </div>
          </div>

          {/* Centered App Preview Window */}
          <div id="how-it-works" className="mt-12 max-w-4xl mx-auto">
            <div className="rounded-2xl bg-white/20 backdrop-blur-2xl p-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_28px_70px_-15px_rgba(11,27,50,0.55)] border border-white/35">
              {/* Window Top Chrome */}
              <div className="px-4 py-2.5 flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#FF5F56]" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[#FFBD2E]" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[#27C93F]" />
                </div>
                <div className="flex items-center gap-1.5 px-4 py-1 rounded-full bg-white/15 backdrop-blur-md border border-white/25 text-white/90 text-[11px]">
                  <span className="material-symbols-outlined text-[12px]">lock</span>
                  <span>app.meetingnotetaker.ai</span>
                </div>
                <div className="flex items-center gap-2 text-white/65">
                  <span className="material-symbols-outlined text-[14px]">crop_square</span>
                  <span className="material-symbols-outlined text-[14px]">close</span>
                </div>
              </div>

              {/* Inner Frosted Dashboard Frame */}
              <div className="rounded-xl bg-white/90 backdrop-blur-2xl text-[#0B1B32] overflow-hidden grid grid-cols-1 md:grid-cols-12 border border-white/75">
                {/* Mini Left Sidebar */}
                <div className="hidden md:flex md:col-span-3 flex-col justify-between bg-white/55 border-r border-white/60 p-4">
                  <div className="space-y-4">
                    <div className="w-8 h-8 rounded-full bg-[#E4EAF1] flex items-center justify-center text-[#26415E]">
                      <span className="material-symbols-outlined text-[18px]">auto_awesome</span>
                    </div>
                    <div className="space-y-1 text-[12px] font-medium text-[#5A627A]">
                      <div className="flex items-center gap-2.5 px-3 py-2 rounded-lg">
                        <span className="material-symbols-outlined text-[16px]">home</span>
                        <span>Overview</span>
                      </div>
                      <div className="flex items-center gap-2.5 px-3 py-2 rounded-lg bg-[#E4EAF1] text-[#26415E] font-semibold">
                        <span className="material-symbols-outlined text-[16px]">videocam</span>
                        <span>Meetings</span>
                      </div>
                      <div className="flex items-center gap-2.5 px-3 py-2 rounded-lg">
                        <span className="material-symbols-outlined text-[16px]">description</span>
                        <span>Notes</span>
                      </div>
                      <div className="flex items-center gap-2.5 px-3 py-2 rounded-lg">
                        <span className="material-symbols-outlined text-[16px]">check_circle</span>
                        <span>Action items</span>
                      </div>
                      <div className="flex items-center gap-2.5 px-3 py-2 rounded-lg">
                        <span className="material-symbols-outlined text-[16px]">calendar_today</span>
                        <span>Calendar</span>
                      </div>
                      <div className="flex items-center gap-2.5 px-3 py-2 rounded-lg">
                        <span className="material-symbols-outlined text-[16px]">hub</span>
                        <span>Integrations</span>
                      </div>
                      <div className="flex items-center gap-2.5 px-3 py-2 rounded-lg">
                        <span className="material-symbols-outlined text-[16px]">settings</span>
                        <span>Settings</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Transcript Content */}
                <div className="md:col-span-9 p-5 sm:p-6 flex flex-col justify-between space-y-4 bg-white/60">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="font-headline-md text-[17px] font-bold text-[#0B1B32]">
                        Product Strategy Sync
                      </h3>
                      <p className="text-[11px] text-[#73788C] mt-0.5 flex items-center gap-2">
                        <span>May 15, 2024</span>
                        <span>•</span>
                        <span>10:00 AM</span>
                        <span>•</span>
                        <span>45:32</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="px-3 py-1 rounded-lg btn-glass-light text-[11px] font-semibold text-[#26415E] flex items-center gap-1">
                        <span className="material-symbols-outlined text-[13px]">share</span>
                        Share
                      </span>
                      <span className="w-7 h-7 rounded-lg btn-glass-light flex items-center justify-center text-[#73788C]">
                        <span className="material-symbols-outlined text-[15px]">more_horiz</span>
                      </span>
                    </div>
                  </div>

                  {/* Dual Columns: You vs Them */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* You */}
                    <div className="rounded-xl border border-[#26415E]/20 bg-[#E4EAF1]/55 backdrop-blur-md p-4 space-y-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)]">
                      <div className="flex items-center gap-1.5 text-[#26415E] font-bold text-[13px] pb-1">
                        <span className="material-symbols-outlined text-[16px]">person</span>
                        <span>You</span>
                      </div>
                      <div className="space-y-2.5 text-[11.5px] leading-relaxed text-[#333B52]">
                        <div className="flex gap-2.5">
                          <span className="text-[#8E95AD] shrink-0">00:03</span>
                          <p>Thanks for joining. Let&apos;s start with a quick recap of where we left off.</p>
                        </div>
                        <div className="flex gap-2.5">
                          <span className="text-[#8E95AD] shrink-0">00:10</span>
                          <p>Sounds good. Our main goal this quarter is to improve onboarding activation.</p>
                        </div>
                        <div className="flex gap-2.5">
                          <span className="text-[#8E95AD] shrink-0">00:21</span>
                          <p>Right. The new flow should help users reach value faster.</p>
                        </div>
                        <div className="flex gap-2.5">
                          <span className="text-[#8E95AD] shrink-0">00:32</span>
                          <p>Agreed. We&apos;ll also run a targeted campaign to drive awareness.</p>
                        </div>
                      </div>
                    </div>

                    {/* Them */}
                    <div className="rounded-xl border border-[#D182BA]/25 bg-[#FDE2F5]/55 backdrop-blur-md p-4 space-y-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.75)]">
                      <div className="flex items-center gap-1.5 text-[#C66EAE] font-bold text-[13px] pb-1">
                        <span className="material-symbols-outlined text-[16px]">person</span>
                        <span>Them</span>
                      </div>
                      <div className="space-y-2.5 text-[11.5px] leading-relaxed text-[#333B52]">
                        <div className="flex gap-2.5">
                          <span className="text-[#8E95AD] shrink-0">00:05</span>
                          <p>Happy to be here! Yes, let&apos;s dive in.</p>
                        </div>
                        <div className="flex gap-2.5">
                          <span className="text-[#8E95AD] shrink-0">00:14</span>
                          <p>I think focusing on the first 7 days is key.</p>
                        </div>
                        <div className="flex gap-2.5">
                          <span className="text-[#8E95AD] shrink-0">00:24</span>
                          <p>We&apos;ve already tested a few ideas that show promising results.</p>
                        </div>
                        <div className="flex gap-2.5">
                          <span className="text-[#8E95AD] shrink-0">00:34</span>
                          <p>I can own the campaign plan and share a draft by Friday.</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Audio Scrubber Bar */}
                  <div className="flex items-center gap-3 pt-1">
                    <div className="w-8 h-8 rounded-full btn-glass-primary flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-[18px]">play_arrow</span>
                    </div>
                    <span className="text-[11px] text-[#73788C] font-medium shrink-0">00:00</span>
                    <div className="flex-1 flex items-center gap-[3px] h-7 overflow-hidden">
                      {WAVEFORM_HEIGHTS.map((h, i) => (
                        <span
                          key={i}
                          className="flex-1 rounded-full"
                          style={{
                            height: `${Math.max(18, h * 0.28)}px`,
                            backgroundColor: i < 20 ? '#26415E' : '#E2A4D3',
                          }}
                        />
                      ))}
                    </div>
                    <span className="text-[11px] text-[#73788C] font-medium shrink-0">45:32</span>
                    <span className="px-2 py-0.5 rounded-md border border-[#E2E5F2] text-[10px] font-semibold text-[#474C5E]">
                      1x
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 3 Glassmorphic Feature Cards */}
          <section id="features" className="mt-10 max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="rounded-2xl glass-card p-6 hover:-translate-y-0.5 transition-all">
              <div className="w-11 h-11 rounded-full bg-white/15 border border-white/25 flex items-center justify-center text-[#FFD2DE] mb-4 shadow-sm">
                <span className="material-symbols-outlined text-[22px]">visibility_off</span>
              </div>
              <h3 className="font-headline-md text-[15px] font-bold text-white mb-1.5">No bot joins your call</h3>
              <p className="text-[12.5px] text-[#FFE4EC]/80 leading-relaxed">
                We record from your device, not the meeting. No awkward bots. No extra participants. Just seamless capture.
              </p>
            </div>

            <div className="rounded-2xl glass-card p-6 hover:-translate-y-0.5 transition-all">
              <div className="w-11 h-11 rounded-full bg-white/15 border border-white/25 flex items-center justify-center text-[#FFB0C6] mb-4 shadow-sm">
                <span className="material-symbols-outlined text-[22px]">mark_email_read</span>
              </div>
              <h3 className="font-headline-md text-[15px] font-bold text-white mb-1.5">Auto action-item emails</h3>
              <p className="text-[12.5px] text-[#FFE4EC]/80 leading-relaxed">
                Action items are identified, assigned, and emailed to owners—so nothing falls through the cracks.
              </p>
            </div>

            <div className="rounded-2xl glass-card p-6 hover:-translate-y-0.5 transition-all">
              <div className="w-11 h-11 rounded-full bg-white/15 border border-white/25 flex items-center justify-center text-[#FFD2DE] mb-4 shadow-sm">
                <span className="material-symbols-outlined text-[22px]">calendar_month</span>
              </div>
              <h3 className="font-headline-md text-[15px] font-bold text-white mb-1.5">
                Synced with Google Calendar
              </h3>
              <p className="text-[12.5px] text-[#FFE4EC]/80 leading-relaxed">
                Meetings are added automatically. Notes, summaries, and tasks are attached to the event.
              </p>
            </div>
          </section>

          {/* Testimonial & Integrations Banner */}
          <section
            id="pricing"
            className="mt-8 max-w-4xl mx-auto rounded-2xl glass-card px-6 py-7 text-center text-white"
          >
            <div className="flex items-center justify-center gap-1 text-[#FFB0C6] mb-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <span key={i} className="material-symbols-outlined text-[16px] filled">
                  star
                </span>
              ))}
            </div>
            <p className="font-headline-md text-[16px] sm:text-[18px] font-bold">
              &ldquo;It&apos;s like having a personal assistant in every meeting.&rdquo;
            </p>
            <p className="text-[12px] text-white/75 mt-1">Meeting Notetaker saves us hours every week.</p>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-6 sm:gap-10 text-white/90">
              <span className="font-headline-md text-[15px] font-bold tracking-tight opacity-90">slack</span>
              <span className="font-headline-md text-[15px] font-semibold opacity-90">Notion</span>

              <div className="flex items-center gap-2.5 text-left px-2">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#D43C64] to-[#500114] border border-white/25 flex items-center justify-center text-[11px] font-bold text-white">
                  SC
                </div>
                <div>
                  <p className="text-[11px] font-bold leading-tight">Sarah Chen</p>
                  <p className="text-[10px] text-white/65">Head of Operations, ClearPath</p>
                </div>
              </div>

              <span className="font-headline-md text-[15px] font-bold opacity-90">loom</span>
              <span className="font-headline-md text-[16px] italic font-semibold opacity-90">Canva</span>
            </div>
          </section>
        </main>
      </div>

      {/* Deep Crimson Glass Footer */}
      <footer id="privacy" className="relative z-10 bg-[#120106]/80 backdrop-blur-md text-white border-t border-white/15">
        <div className="max-w-5xl mx-auto px-6 py-12 grid grid-cols-2 md:grid-cols-6 gap-8 text-[12px]">
          <div className="col-span-2 space-y-4">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[20px] text-[#FFD2DE]">auto_awesome</span>
              <span className="font-headline-md text-[15px] font-bold">Meeting Notetaker</span>
            </div>
            <p className="text-white/60 leading-relaxed max-w-xs">
              AI meeting assistant that captures what matters and gets things done for you.
            </p>
            <div className="flex items-center gap-2.5 text-white/70">
              <span className="w-8 h-8 rounded-full border border-white/20 flex items-center justify-center text-[11px] font-bold">
                in
              </span>
              <span className="w-8 h-8 rounded-full border border-white/20 flex items-center justify-center text-[12px]">
                𝕏
              </span>
              <span className="w-8 h-8 rounded-full border border-white/20 flex items-center justify-center">
                <span className="material-symbols-outlined text-[15px]">mail</span>
              </span>
            </div>
          </div>

          <div className="space-y-2.5">
            <p className="font-bold text-[#FFB0C6]">Product</p>
            <ul className="space-y-1.5 text-white/65">
              <li>Features</li>
              <li>How it works</li>
              <li>Pricing</li>
              <li>Integrations</li>
              <li>Changelog</li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <p className="font-bold text-[#FFB0C6]">Resources</p>
            <ul className="space-y-1.5 text-white/65">
              <li>Help center</li>
              <li>Templates</li>
              <li>Blog</li>
              <li>Webinars</li>
              <li>Privacy</li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <p className="font-bold text-[#FFB0C6]">Company</p>
            <ul className="space-y-1.5 text-white/65">
              <li>About us</li>
              <li>Careers</li>
              <li>Contact us</li>
              <li>Status</li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <p className="font-bold text-[#FFB0C6]">Legal</p>
            <ul className="space-y-1.5 text-white/65">
              <li>Privacy policy</li>
              <li>Terms of service</li>
              <li>Security</li>
              <li>GDPR</li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/10 py-4 text-center text-[11px] text-white/45">
          © 2026 Meeting Notetaker. All rights reserved.
        </div>
      </footer>

      {/* Login Modal Overlay */}
      {showLogin && <LoginModal onClose={() => setShowLogin(false)} />}
    </div>
  );
};
