import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { UserProfile } from '../../hooks/useAuth';
import { apiFetch } from '../../lib/api';

type WorkspaceRole = 'admin' | 'member' | 'viewer';

interface InvitedMember {
  id: string;
  email: string;
  role: WorkspaceRole;
  note?: string;
  status: 'email_sent' | 'pending' | 'existing_user_invited';
  invitedAt: string;
}

interface WorkspacePageProps {
  user?: UserProfile | null;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const ROLE_OPTIONS: { value: WorkspaceRole; label: string; desc: string }[] = [
  { value: 'member', label: 'Member', desc: 'View & edit shared notes and action items' },
  { value: 'admin', label: 'Admin', desc: 'Full workspace control & member management' },
  { value: 'viewer', label: 'Viewer', desc: 'Read-only access to transcripts & summaries' },
];

export const WorkspacePage: React.FC<WorkspacePageProps> = ({ user }) => {
  const storageKey = `notetaker_workspace_invites_${user?.id || 'default'}`;

  const [members, setMembers] = useState<InvitedMember[]>(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      return saved ? (JSON.parse(saved) as InvitedMember[]) : [];
    } catch {
      return [];
    }
  });

  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [emailInput, setEmailInput] = useState('');
  const [pendingEmails, setPendingEmails] = useState<string[]>([]);
  const [role, setRole] = useState<WorkspaceRole>('member');
  const [note, setNote] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      setMembers(saved ? (JSON.parse(saved) as InvitedMember[]) : []);
    } catch {
      setMembers([]);
    }
  }, [storageKey]);

  const persistMembers = (next: InvitedMember[]) => {
    setMembers(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  };

  const inviteShareLink = `${window.location.origin}/login?invite=workspace`;

  const resetModal = () => {
    setEmailInput('');
    setPendingEmails([]);
    setRole('member');
    setNote('');
    setErrorMsg(null);
  };

  const closeModal = () => {
    setIsInviteOpen(false);
    resetModal();
  };

  const addEmailChip = (raw: string) => {
    const cleaned = raw.trim().toLowerCase().replace(/,+$/, '');
    if (!cleaned) return true;

    if (!EMAIL_REGEX.test(cleaned)) {
      setErrorMsg(`"${cleaned}" is not a valid email address.`);
      return false;
    }

    if (user?.email && cleaned === user.email.toLowerCase()) {
      setErrorMsg('You are already the workspace owner.');
      return false;
    }

    if (!pendingEmails.includes(cleaned)) {
      setPendingEmails((prev) => [...prev, cleaned]);
    }
    setEmailInput('');
    setErrorMsg(null);
    return true;
  };

  const handleEmailKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      if (emailInput.trim()) {
        e.preventDefault();
        addEmailChip(emailInput);
      }
    } else if (e.key === 'Backspace' && !emailInput && pendingEmails.length > 0) {
      setPendingEmails((prev) => prev.slice(0, -1));
    }
  };

  const buildMailtoHref = (recipients: string[], inviteNote?: string) => {
    const subject = encodeURIComponent('Join my Team Workspace on Meeting Notetaker');
    const bodyText = [
      `Hi,`,
      ``,
      `${user?.full_name || user?.email || 'A teammate'} invited you to collaborate on Meeting Notetaker (${inviteShareLink}).`,
      inviteNote ? `\nNote: ${inviteNote}` : '',
      ``,
      `Sign in here to view shared transcripts, summaries, and action items:`,
      inviteShareLink,
    ]
      .filter(Boolean)
      .join('\n');
    return `mailto:${encodeURIComponent(recipients.join(','))}?subject=${subject}&body=${encodeURIComponent(bodyText)}`;
  };

  const handleCopyInviteLink = async () => {
    try {
      await navigator.clipboard.writeText(inviteShareLink);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      setErrorMsg('Could not copy invite link automatically.');
    }
  };

  const handleSendInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const trimmed = emailInput.trim().toLowerCase();
    let targetEmails = [...pendingEmails];

    if (trimmed) {
      if (!EMAIL_REGEX.test(trimmed)) {
        setErrorMsg(`"${trimmed}" is not a valid email address.`);
        return;
      }
      if (user?.email && trimmed === user.email.toLowerCase()) {
        setErrorMsg('You are already the workspace owner.');
        return;
      }
      if (!targetEmails.includes(trimmed)) {
        targetEmails.push(trimmed);
      }
    }

    if (targetEmails.length === 0) {
      setErrorMsg('Please enter at least one team member email address.');
      return;
    }

    setIsSending(true);
    let backendDispatched = false;
    const statusByEmail: Record<string, InvitedMember['status']> = {};

    try {
      const data = await apiFetch<{ email_dispatched?: boolean; results?: any[] }>('/api/workspace/invite', {
        method: 'POST',
        body: JSON.stringify({
          emails: targetEmails,
          role,
          note: note.trim() || undefined,
          inviter_id: user?.id,
          inviter_email: user?.email,
        }),
      });

      backendDispatched = Boolean(data?.email_dispatched);
      if (Array.isArray(data?.results)) {
        for (const item of data.results) {
          if (item?.email && item?.status) {
            statusByEmail[item.email.toLowerCase()] = item.status;
          }
        }
      }
    } catch {
      // Backend optional when offline; keep smooth local workspace persistence
    } finally {
      setIsSending(false);
    }

    const nowIso = new Date().toISOString();
    const updated = [...members];

    for (const email of targetEmails) {
      const existingIdx = updated.findIndex((m) => m.email.toLowerCase() === email.toLowerCase());
      const nextRecord: InvitedMember = {
        id: existingIdx >= 0 ? updated[existingIdx].id : `${Date.now()}-${email}`,
        email,
        role,
        note: note.trim() || undefined,
        status: statusByEmail[email] || (backendDispatched ? 'email_sent' : 'pending'),
        invitedAt: nowIso,
      };
      if (existingIdx >= 0) {
        updated[existingIdx] = nextRecord;
      } else {
        updated.unshift(nextRecord);
      }
    }

    persistMembers(updated);
    setBannerMsg(
      backendDispatched
        ? `Invite email sent to ${targetEmails.join(', ')}.`
        : `Invitation created for ${targetEmails.join(', ')}. Use "Email Invite" or copy the workspace link anytime.`
    );
    closeModal();
  };

  const handleRoleChange = (memberId: string, nextRole: WorkspaceRole) => {
    persistMembers(members.map((m) => (m.id === memberId ? { ...m, role: nextRole } : m)));
  };

  const handleRemoveMember = (memberId: string) => {
    persistMembers(members.filter((m) => m.id !== memberId));
  };

  const openModalWithReset = () => {
    resetModal();
    setIsInviteOpen(true);
  };

  return (
    <div className="flex flex-col w-full min-w-0 pb-16 space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-headline-xl text-headline-xl text-navy-dark tracking-tight">Team Workspace</h1>
          <p className="font-body-md text-on-surface-variant text-[14px]">
            Shared notes, team members, and centralized meeting spaces
          </p>
        </div>

        <button
          type="button"
          onClick={openModalWithReset}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full btn-glass-primary font-label-md text-[13px] font-bold self-start sm:self-auto"
        >
          <span className="material-symbols-outlined text-[18px]">person_add</span>
          <span>Invite Team Members</span>
        </button>
      </div>

      {/* Confirmation Banner */}
      {bannerMsg && (
        <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#E4EAF1]/80 border border-[#26415E]/20 px-5 py-3.5 text-[#0B1B32] shadow-sm">
          <div className="flex items-center gap-2.5 text-[13px] font-medium">
            <span className="material-symbols-outlined text-[#26415E] text-[20px]">mark_email_read</span>
            <span>{bannerMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setBannerMsg(null)}
            className="text-outline hover:text-navy-dark p-1 rounded-full transition-colors"
            aria-label="Dismiss notification"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>
      )}

      {members.length === 0 ? (
        <div className="p-8 rounded-2xl glass-card text-center space-y-4 max-w-lg mx-auto mt-8">
          <div className="w-16 h-16 rounded-2xl bg-secondary-fixed/60 flex items-center justify-center text-secondary mx-auto">
            <span className="material-symbols-outlined text-[32px]">group_add</span>
          </div>
          <h3 className="font-headline-lg text-navy-dark">Invite your team to Notetaker</h3>
          <p className="font-body-md text-on-surface-variant text-[14px]">
            Collaborate on shared action items, view team meeting history, and auto-dispatch notes across your organization.
          </p>
          <button
            type="button"
            onClick={openModalWithReset}
            className="px-6 py-2.5 rounded-full btn-glass-primary font-bold inline-flex items-center gap-2"
          >
            <span className="material-symbols-outlined text-[18px]">mail</span>
            <span>Invite Team Members</span>
          </button>
        </div>
      ) : (
        <div className="glass-card rounded-3xl overflow-hidden">
          <div className="px-6 py-4 border-b border-white/20 flex items-center justify-between flex-wrap gap-3 bg-white/10">
            <div>
              <h2 className="font-headline-md text-[16px] text-navy-dark font-bold">
                Workspace Members ({members.length + 1})
              </h2>
              <p className="font-body-sm text-[12px] text-outline">
                People invited via email to collaborate on shared transcripts and action items
              </p>
            </div>

            <button
              type="button"
              onClick={handleCopyInviteLink}
              className="px-4 py-1.5 rounded-full btn-glass-light text-[#26415E] font-label-sm text-[12px] font-bold inline-flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[16px]">
                {copiedLink ? 'check' : 'link'}
              </span>
              <span>{copiedLink ? 'Invite Link Copied' : 'Copy Invite Link'}</span>
            </button>
          </div>

          <div className="divide-y divide-white/15">
            {/* Workspace Owner Row */}
            <div className="px-6 py-4 flex items-center justify-between gap-4 flex-wrap">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-10 h-10 rounded-full bg-white/20 border border-white/30 text-white font-bold text-[14px] flex items-center justify-center shrink-0">
                  {(user?.full_name || user?.email || 'Y')[0].toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="font-headline-md text-[14px] text-navy-dark font-bold truncate">
                    {user?.full_name || user?.email || 'Workspace Owner'} (You)
                  </p>
                  <p className="font-body-sm text-[12px] text-outline truncate">
                    {user?.email || 'Signed-in workspace owner'}
                  </p>
                </div>
              </div>
              <span className="px-3 py-1 rounded-full bg-white/15 border border-white/25 text-white font-label-sm text-[11px] font-bold">
                Owner
              </span>
            </div>

            {/* Invited Members */}
            {members.map((member) => (
              <div
                key={member.id}
                className="px-6 py-4 flex items-center justify-between gap-4 flex-wrap hover:bg-white/10 transition-colors"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-secondary-fixed text-secondary font-bold text-[14px] flex items-center justify-center shrink-0">
                    {member.email[0].toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-headline-md text-[14px] text-navy-dark font-bold truncate">
                        {member.email}
                      </p>
                      <span
                        className={`px-2.5 py-0.5 rounded-full font-label-sm text-[10px] font-bold ${
                          member.status === 'email_sent'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-secondary-fixed text-on-secondary-fixed'
                        }`}
                      >
                        {member.status === 'email_sent'
                          ? 'Invite Sent'
                          : member.status === 'existing_user_invited'
                          ? 'Existing Account'
                          : 'Invited via Email'}
                      </span>
                    </div>
                    <p className="font-body-sm text-[12px] text-outline truncate">
                      Invited {new Date(member.invitedAt).toLocaleDateString()}
                      {member.note ? ` • "${member.note}"` : ''}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={member.role}
                    onChange={(e) => handleRoleChange(member.id, e.target.value as WorkspaceRole)}
                    className="rounded-full border border-white/30 bg-white/15 backdrop-blur-md px-3 py-1.5 text-[12px] font-semibold text-white outline-none focus:ring-2 focus:ring-white/35 [&>option]:text-[#0B1B32]"
                    aria-label={`Role for ${member.email}`}
                  >
                    <option value="member">Member</option>
                    <option value="admin">Admin</option>
                    <option value="viewer">Viewer</option>
                  </select>

                  <a
                    href={buildMailtoHref([member.email], member.note)}
                    className="px-3 py-1.5 rounded-full btn-glass-chip-slate text-[12px] font-bold inline-flex items-center gap-1"
                    title="Send email using your mail app"
                  >
                    <span className="material-symbols-outlined text-[15px]">mail</span>
                    <span>Email Invite</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => handleRemoveMember(member.id)}
                    className="w-8 h-8 rounded-full text-outline hover:text-error hover:bg-error-container/30 flex items-center justify-center transition-colors"
                    title="Remove invite"
                    aria-label={`Remove ${member.email}`}
                  >
                    <span className="material-symbols-outlined text-[18px]">delete</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Invite Team Members Modal */}
      {isInviteOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] !m-0 flex items-center justify-center bg-navy-dark/45 backdrop-blur-sm p-4"
            onClick={closeModal}
          >
            <div
              className="w-full max-w-lg rounded-3xl glass-modal p-7 space-y-5"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-secondary-fixed/70 text-secondary flex items-center justify-center">
                    <span className="material-symbols-outlined text-[24px]">mail</span>
                  </div>
                  <div>
                    <h2 className="font-headline-lg text-[20px] text-navy-dark font-bold">
                      Invite Team Members
                    </h2>
                    <p className="font-body-sm text-outline text-[13px]">
                      Send an email invite to collaborate in your Notetaker workspace
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={closeModal}
                  className="w-9 h-9 rounded-full bg-surface-container-low text-outline hover:text-navy-dark hover:bg-surface-container flex items-center justify-center transition-colors"
                  aria-label="Close modal"
                >
                  <span className="material-symbols-outlined text-[20px]">close</span>
                </button>
              </div>

              <form onSubmit={handleSendInvite} className="space-y-4">
                {/* Email Chips + Input */}
                <div>
                  <label className="block font-label-sm text-[12px] font-bold text-navy-dark mb-1.5">
                    Team Member Email Address *
                  </label>
                  <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-outline-variant/45 bg-surface-container-low/40 px-3 py-2.5 focus-within:ring-2 focus-within:ring-[#26415E]/35 focus-within:border-[#26415E] transition-all">
                    {pendingEmails.map((em) => (
                      <span
                        key={em}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E4EAF1] text-[#26415E] text-[12px] font-bold"
                      >
                        <span>{em}</span>
                        <button
                          type="button"
                          onClick={() => setPendingEmails((prev) => prev.filter((item) => item !== em))}
                          className="hover:text-error flex items-center justify-center"
                          aria-label={`Remove ${em}`}
                        >
                          <span className="material-symbols-outlined text-[14px]">close</span>
                        </button>
                      </span>
                    ))}
                    <input
                      type="email"
                      value={emailInput}
                      onChange={(e) => {
                        setEmailInput(e.target.value);
                        if (errorMsg) setErrorMsg(null);
                      }}
                      onKeyDown={handleEmailKeyDown}
                      placeholder={
                        pendingEmails.length === 0
                          ? 'colleague@company.com (press Enter to add multiple)'
                          : 'Add another email...'
                      }
                      className="flex-1 min-w-[200px] bg-transparent text-[13px] text-navy-dark placeholder:text-outline outline-none py-1 px-1"
                      autoFocus
                    />
                    {emailInput.trim() && (
                      <button
                        type="button"
                        onClick={() => addEmailChip(emailInput)}
                        className="px-3 py-1 rounded-full bg-white border border-outline-variant/40 text-[#26415E] text-[11px] font-bold hover:bg-[#E4EAF1]/60 transition-colors"
                      >
                        + Add
                      </button>
                    )}
                  </div>
                </div>

                {/* Role Selection */}
                <div>
                  <label className="block font-label-sm text-[12px] font-bold text-navy-dark mb-1.5">
                    Workspace Role
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {ROLE_OPTIONS.map((opt) => {
                      const active = role === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setRole(opt.value)}
                          className={`p-3 rounded-2xl border text-left transition-all ${
                            active
                              ? 'border-[#26415E] bg-[#E4EAF1]/50 ring-2 ring-[#26415E]/20'
                              : 'border-outline-variant/40 bg-white hover:bg-surface-container-low/60'
                          }`}
                        >
                          <p className="font-headline-md text-[13px] font-bold text-navy-dark">{opt.label}</p>
                          <p className="font-body-sm text-[11px] text-outline leading-snug mt-0.5">{opt.desc}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Optional Message */}
                <div>
                  <label className="block font-label-sm text-[12px] font-bold text-navy-dark mb-1.5">
                    Personal Note (optional)
                  </label>
                  <textarea
                    rows={2}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Join our workspace to access meeting transcripts and action items."
                    className="w-full rounded-2xl border border-outline-variant/45 bg-surface-container-low/40 px-4 py-2.5 text-[13px] text-navy-dark placeholder:text-outline outline-none focus:ring-2 focus:ring-[#26415E]/35 focus:border-[#26415E] resize-none"
                  />
                </div>

                {errorMsg && (
                  <div className="rounded-2xl bg-error-container/50 border border-error/25 px-4 py-2.5 text-[12px] font-semibold text-error">
                    {errorMsg}
                  </div>
                )}

                <div className="flex items-center justify-between gap-3 pt-2 flex-wrap">
                  <button
                    type="button"
                    onClick={handleCopyInviteLink}
                    className="px-4 py-2 rounded-full btn-glass-light text-[12px] font-bold inline-flex items-center gap-1.5"
                  >
                    <span className="material-symbols-outlined text-[16px]">
                      {copiedLink ? 'check' : 'content_copy'}
                    </span>
                    <span>{copiedLink ? 'Link Copied!' : 'Copy Invite Link'}</span>
                  </button>

                  <div className="flex items-center gap-2.5 ml-auto">
                    <button
                      type="button"
                      onClick={closeModal}
                      className="px-5 py-2.5 rounded-full btn-glass-light font-label-md text-[13px] font-bold"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isSending}
                      className="px-6 py-2.5 rounded-full btn-glass-primary font-label-md text-[13px] font-bold disabled:opacity-60 inline-flex items-center gap-1.5"
                    >
                      <span className="material-symbols-outlined text-[17px]">send</span>
                      <span>{isSending ? 'Sending...' : 'Send Invite'}</span>
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
