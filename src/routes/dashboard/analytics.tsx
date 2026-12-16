import React from 'react';

export const AnalyticsPage: React.FC = () => {
  return (
    <div className="flex flex-col w-full min-w-0 pb-16 space-y-6">
      <div>
        <h1 className="font-headline-xl text-headline-xl text-navy-dark tracking-tight">Meeting Analytics</h1>
        <p className="font-body-md text-on-surface-variant text-[14px]">
          Speaking ratios, meeting frequency, and transcription insights
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Speaking Ratio Card */}
        <div className="p-6 rounded-2xl glass-card space-y-4">
          <h3 className="font-headline-md text-navy-dark font-bold">Talk vs. Listen Ratio (You vs. Them)</h3>
          <div className="w-full h-5 p-1 rounded-full bg-white/10 backdrop-blur-md border border-white/25 shadow-[inset_0_1px_4px_rgba(0,0,0,0.28)] overflow-hidden flex items-center gap-1">
            <div
              className="h-full rounded-full bg-gradient-to-r from-white via-[#FFF5F7] to-[#FFD2DF] shadow-[0_0_14px_rgba(255,255,255,0.45)] transition-all duration-500"
              style={{ width: '42%' }}
            ></div>
            <div
              className="h-full flex-1 rounded-full bg-gradient-to-r from-[#FF467A]/85 to-[#C81044]/75 border border-white/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.25)] transition-all duration-500"
            ></div>
          </div>
          <div className="flex items-center justify-between text-body-sm font-semibold">
            <span className="inline-flex items-center gap-2 text-white">
              <span className="w-2.5 h-2.5 rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.75)]"></span>
              You: 42%
            </span>
            <span className="inline-flex items-center gap-2 text-[#FFD2DE]">
              <span className="w-2.5 h-2.5 rounded-full bg-[#FF467A] shadow-[0_0_8px_rgba(255,70,122,0.8)]"></span>
              Them: 58%
            </span>
          </div>
        </div>

        {/* Meeting Velocity */}
        <div className="p-6 rounded-2xl glass-card space-y-4">
          <h3 className="font-headline-md text-navy-dark font-bold">Weekly Meeting Hours</h3>
          <div className="flex items-baseline gap-3">
            <span className="font-display-hero text-[40px] text-navy-dark">12.4 hrs</span>
            <span className="text-primary font-bold text-[13px] bg-primary-fixed/40 px-2.5 py-0.5 rounded-full">
              -15% vs last week
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
