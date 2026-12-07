import { FormEvent, useCallback, useEffect, useState } from 'react';
import {
  Check,
  Eye,
  EyeOff,
  Globe,
  Inbox,
  Lock,
  LogOut,
  Mail,
  PenSquare,
  RefreshCw,
  Reply,
  Send,
  ShieldCheck,
  Star,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  DEFAULT_STAFF_ACCOUNTS,
  InquiryRecord,
  SiteSettingsData,
  STAFF_DOMAIN,
  StaffAccount,
  StaffDirectoryEntry,
  StaffMessage,
} from '../data/companyData';
import {
  AuthUser,
  deleteStaffMessage,
  loadAdminInquiries,
  loadAllStaffAccountsForAdmin,
  loadMyStaffMessages,
  loadStaffDirectory,
  loginStaffMailbox,
  markStaffMessageRead,
  sendStaffMessage,
  toggleStaffMessageStar,
} from '../services/siteContentService';
import { StaffAccountsManager } from './StaffAccountsManager';

interface StaffMailPortalProps {
  isOpen: boolean;
  onClose: () => void;
  user: AuthUser | null;
  isAdmin: boolean;
  siteSettings: SiteSettingsData;
  onAuthenticated: (user: AuthUser, mailbox?: StaffDirectoryEntry | null) => void;
  onSignOut: () => void;
  onMailboxResolved?: (mailbox: StaffDirectoryEntry | null) => void;
}

type MailView = 'inbox' | 'sent' | 'compose' | 'directory' | 'admin-enquiries';

export function StaffMailPortal({
  isOpen,
  onClose,
  user,
  isAdmin,
  siteSettings,
  onAuthenticated,
  onSignOut,
  onMailboxResolved,
}: StaffMailPortalProps) {
  const [loading, setLoading] = useState(false);
  const [myMailbox, setMyMailbox] = useState<StaffDirectoryEntry | null>(null);
  const [directory, setDirectory] = useState<StaffDirectoryEntry[]>(DEFAULT_STAFF_ACCOUNTS);
  const [adminAccounts, setAdminAccounts] = useState<StaffAccount[]>(DEFAULT_STAFF_ACCOUNTS);
  const [messages, setMessages] = useState<StaffMessage[]>([]);
  const [inquiries, setInquiries] = useState<InquiryRecord[]>([]);
  const [activeView, setActiveView] = useState<MailView>('inbox');
  const [selectedMessage, setSelectedMessage] = useState<StaffMessage | null>(null);
  const [statusBanner, setStatusBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  // Staff login fields (when not signed in)
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loggingIn, setLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState('');

  // Compose state
  const [senderAlias, setSenderAlias] = useState<string>('');
  const [toEmail, setToEmail] = useState<string>('tracy.lawson@neworthprimeltd.com');
  const [subject, setSubject] = useState<string>('');
  const [body, setBody] = useState<string>('');
  const [sending, setSending] = useState(false);

  const showStatus = (type: 'success' | 'error', text: string) => {
    setStatusBanner({ type, text });
    window.setTimeout(() => setStatusBanner(null), 4500);
  };

  const refreshPortalData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [dirList, loadedMsgs] = await Promise.all([
        loadStaffDirectory(),
        loadMyStaffMessages(),
      ]);

      if (dirList.length > 0) {
        setDirectory(dirList);
        const matched =
          dirList.find((d) => d.email.toLowerCase() === user.email.toLowerCase()) ||
          (isAdmin ? dirList[0] : null);
        setMyMailbox(matched);
        onMailboxResolved?.(matched);
        if (matched && !senderAlias) {
          setSenderAlias(matched.email);
        }
      }
      setMessages(loadedMsgs);

      if (isAdmin) {
        const [accList, inqList] = await Promise.all([
          loadAllStaffAccountsForAdmin(),
          loadAdminInquiries(),
        ]);
        if (accList.length > 0) setAdminAccounts(accList);
        setInquiries(inqList);
      }
    } catch {
      showStatus('error', 'Unable to sync staff mailbox. Please check your connection.');
    } finally {
      setLoading(false);
    }
  }, [user, isAdmin, onMailboxResolved, senderAlias]);

  useEffect(() => {
    if (isOpen && user) {
      void refreshPortalData();
    }
  }, [isOpen, user, refreshPortalData]);

  if (!isOpen) return null;

  const handleStaffLoginSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoginError('');
    if (!loginEmail.trim() || !loginPassword) {
      setLoginError(`Enter your @${STAFF_DOMAIN} email and password.`);
      return;
    }
    setLoggingIn(true);
    try {
      const res = await loginStaffMailbox(loginEmail.trim().toLowerCase(), loginPassword);
      setMyMailbox(res.mailbox);
      setSenderAlias(res.mailbox.email);
      setLoginPassword('');
      onAuthenticated(res.user, res.mailbox);
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Unable to sign in to Staff Mail.');
    } finally {
      setLoggingIn(false);
    }
  };

  const activeFromEmail = isAdmin && senderAlias ? senderAlias : myMailbox?.email || '';
  const activeFromEntry =
    directory.find((d) => d.email === activeFromEmail) || myMailbox;

  const inboxMessages = messages.filter((m) =>
    isAdmin ? m.fromEmail !== activeFromEmail : m.toEmail === myMailbox?.email
  );
  const sentMessages = messages.filter((m) =>
    isAdmin ? m.fromEmail === activeFromEmail : m.fromEmail === myMailbox?.email
  );
  const unreadCount = inboxMessages.filter((m) => !m.readByRecipient).length;

  const handleOpenMessage = async (msg: StaffMessage) => {
    setSelectedMessage(msg);
    if (!msg.readByRecipient && msg.toEmail === myMailbox?.email) {
      try {
        await markStaffMessageRead(msg.id, true);
        setMessages((prev) =>
          prev.map((m) => (m.id === msg.id ? { ...m, readByRecipient: true } : m))
        );
      } catch {
        // Non-blocking read receipt
      }
    }
  };

  const handleToggleStar = async (msg: StaffMessage) => {
    const nextStar = !msg.starred;
    setMessages((prev) =>
      prev.map((m) => (m.id === msg.id ? { ...m, starred: nextStar } : m))
    );
    if (selectedMessage?.id === msg.id) {
      setSelectedMessage({ ...msg, starred: nextStar });
    }
    try {
      await toggleStaffMessageStar(msg.id, nextStar);
    } catch {
      // Revert if failed
      setMessages((prev) =>
        prev.map((m) => (m.id === msg.id ? { ...m, starred: msg.starred } : m))
      );
    }
  };

  const handleReplyToMessage = (msg: StaffMessage) => {
    setToEmail(msg.fromEmail);
    setSubject(msg.subject.startsWith('Re:') ? msg.subject : `Re: ${msg.subject}`);
    setBody(`\n\n--- Original Message from ${msg.fromName} (${msg.fromEmail}) ---\n${msg.body}`);
    setSelectedMessage(null);
    setActiveView('compose');
  };

  const handleSendMail = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user || !activeFromEntry) return;

    const cleanRecipient = toEmail.trim().toLowerCase();
    if (!cleanRecipient.endsWith(`@${STAFF_DOMAIN}`) || cleanRecipient.length < 7) {
      showStatus('error', `Recipient must be a valid @${STAFF_DOMAIN} company email address.`);
      return;
    }
    if (subject.trim().length < 2 || body.trim().length < 2) {
      showStatus('error', 'Please enter both a subject and message body.');
      return;
    }

    setSending(true);
    try {
      await sendStaffMessage({
        fromEmail: activeFromEntry.email,
        toEmail: cleanRecipient,
        subject: subject.trim(),
        body: body.trim(),
      });
      setSubject('');
      setBody('');
      showStatus('success', `Email delivered to ${cleanRecipient}.`);
      await refreshPortalData();
      setActiveView('sent');
    } catch {
      showStatus('error', 'Failed to send official staff email. Check permissions and fields.');
    } finally {
      setSending(false);
    }
  };

  const handleForwardInquiryToStaff = (inq: InquiryRecord) => {
    setToEmail(
      inq.division.toLowerCase().includes('cake')
        ? 'cakefarms@neworthprimeltd.com'
        : inq.division.toLowerCase().includes('eulogia')
        ? 'logistics@neworthprimeltd.com'
        : inq.division.toLowerCase().includes('stores')
        ? 'stores@neworthprimeltd.com'
        : inq.division.toLowerCase().includes('essentials')
        ? 'essentials@neworthprimeltd.com'
        : 'info@neworthprimeltd.com'
    );
    setSubject(`Customer Enquiry Routing: ${inq.division} (${inq.name})`);
    setBody(
      `Action required on website enquiry:\n\nCustomer: ${inq.name}${
        inq.organization ? ` (${inq.organization})` : ''
      }\nContact: ${inq.contact}\nDivision: ${inq.division}\n\nMessage:\n${inq.message}`
    );
    setActiveView('compose');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Neworth Prime Staff Email Portal"
    >
      <div className="bg-[#FAF9F6] w-full max-w-6xl h-[92vh] rounded-xl border border-stone-300 shadow-2xl flex flex-col overflow-hidden">
        {/* Top Portal Header */}
        <div className="px-5 sm:px-6 py-4 bg-[#080D1B] text-white flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-white/10 border border-[#D4AA54]/50 flex items-center justify-center shrink-0">
              <Mail className="w-5 h-5 text-[#D4AA54]" />
            </div>
            <div className="min-w-0">
              <p className="font-mono text-[11px] text-[#D4AA54] tracking-wider truncate">
                OFFICIAL CORPORATE WEBMAIL · @{STAFF_DOMAIN}
              </p>
              <h2 className="font-display text-xl sm:text-2xl font-semibold text-white truncate">
                {siteSettings.companyName} Staff Mail
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {user && (
              <button
                type="button"
                onClick={() => void refreshPortalData()}
                title="Refresh mailbox"
                className="w-9 h-9 rounded-md bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close staff mail portal"
              className="w-9 h-9 rounded-md bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Auth / Identity Gate */}
        {!user ? (
          <div className="flex-1 flex items-center justify-center p-6 overflow-y-auto">
            <form
              onSubmit={handleStaffLoginSubmit}
              className="max-w-md w-full bg-white border border-stone-200 rounded-xl p-8 space-y-4"
            >
              <div className="text-center space-y-2">
                <ShieldCheck className="w-11 h-11 text-[#1B4332] mx-auto" />
                <h3 className="font-display text-3xl font-semibold text-[#080D1B]">
                  Company Officials Sign-In
                </h3>
                <p className="text-xs text-stone-600 leading-relaxed">
                  Sign in with your assigned{' '}
                  <span className="font-mono text-[#080D1B] font-medium">@{STAFF_DOMAIN}</span>{' '}
                  email address and password to access internal dispatches and directory.
                </p>
              </div>

              {loginError && (
                <div
                  role="alert"
                  className="px-3.5 py-2.5 text-xs text-red-900 bg-red-50 border border-red-200 rounded-md"
                >
                  {loginError}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Official Company Email
                </label>
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder={`official@${STAFF_DOMAIN}`}
                  className="w-full px-3 py-2 text-sm font-mono bg-white border border-stone-300 rounded-md"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Mailbox Password
                </label>
                <div className="relative">
                  <input
                    type={showLoginPassword ? 'text' : 'password'}
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter your mailbox password"
                    className="w-full px-3 py-2 pr-10 text-sm bg-white border border-stone-300 rounded-md"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword(!showLoginPassword)}
                    aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-500 hover:text-[#080D1B] cursor-pointer"
                  >
                    {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loggingIn}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#080D1B] hover:bg-[#162038] rounded-md cursor-pointer disabled:opacity-50"
              >
                <Lock className="w-4 h-4 text-[#D4AA54]" />
                <span>{loggingIn ? 'Signing In...' : `Sign In to @${STAFF_DOMAIN}`}</span>
              </button>

              <p className="text-[11px] text-center text-stone-500">
                Mailbox accounts and passwords are issued by the site Administrator (admin@neworthprimeltd.com).
              </p>
            </form>
          </div>
        ) : (
          <div className="flex-1 flex flex-col md:flex-row min-h-0">
            {/* Left Sidebar */}
            <aside className="w-full md:w-64 bg-[#F2EFE9] border-b md:border-b-0 md:border-r border-stone-200 p-4 flex flex-col justify-between gap-4 shrink-0">
              <div className="space-y-4">
                {myMailbox && (
                  <div className="bg-white border border-stone-200 rounded-lg p-3.5">
                    <p className="text-[11px] font-mono text-[#B58938] truncate">
                      {myMailbox.division}
                    </p>
                    <p className="font-semibold text-sm text-[#080D1B] truncate mt-0.5">
                      {myMailbox.displayName}
                    </p>
                    <p className="font-mono text-xs text-[#1B4332] truncate mt-0.5">
                      {myMailbox.email}
                    </p>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setSelectedMessage(null);
                    setActiveView('compose');
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#1B4332] hover:bg-[#143326] rounded-md cursor-pointer"
                >
                  <PenSquare className="w-4 h-4 text-[#D4AA54]" />
                  <span>Compose Staff Mail</span>
                </button>

                <nav className="flex md:flex-col gap-1 overflow-x-auto">
                  {[
                    {
                      id: 'inbox' as MailView,
                      label: `Inbox${unreadCount > 0 ? ` (${unreadCount})` : ''}`,
                      icon: Inbox,
                    },
                    {
                      id: 'sent' as MailView,
                      label: `Sent (${sentMessages.length})`,
                      icon: Send,
                    },
                    {
                      id: 'directory' as MailView,
                      label: `Directory (${directory.length})`,
                      icon: Users,
                    },
                    ...(isAdmin
                      ? [
                          {
                            id: 'admin-enquiries' as MailView,
                            label: `Client Enquiries (${inquiries.length})`,
                            icon: Globe,
                          },
                        ]
                      : []),
                  ].map((tab) => {
                    const Icon = tab.icon;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => {
                          setSelectedMessage(null);
                          setActiveView(tab.id);
                        }}
                        className={`flex items-center gap-2.5 px-3 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                          activeView === tab.id
                            ? 'bg-[#080D1B] text-white'
                            : 'text-stone-700 hover:bg-white/70'
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </nav>
              </div>

              <div className="hidden md:flex items-center justify-between pt-3 border-t border-stone-300/70 text-[11px] text-stone-600">
                <span className="truncate">{user.email}</span>
                <button
                  type="button"
                  onClick={() => void onSignOut()}
                  className="font-semibold text-[#080D1B] hover:underline ml-2 shrink-0 cursor-pointer"
                >
                  Sign Out
                </button>
              </div>
            </aside>

            {/* Main Mail Workspace */}
            <div className="flex-1 flex flex-col min-w-0 overflow-hidden bg-white">
              {statusBanner && (
                <div
                  role="status"
                  className={`mx-5 mt-4 px-4 py-2.5 text-xs font-medium rounded-md border flex items-center gap-2 shrink-0 ${
                    statusBanner.type === 'success'
                      ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                      : 'bg-red-50 text-red-900 border-red-200'
                  }`}
                >
                  <Check className="w-4 h-4 shrink-0" />
                  <span>{statusBanner.text}</span>
                </div>
              )}

              <div className="flex-1 overflow-y-auto p-5 sm:p-6">
                {/* INBOX OR SENT */}
                {(activeView === 'inbox' || activeView === 'sent') && (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-stone-200">
                      <h3 className="font-display text-2xl font-semibold text-[#080D1B]">
                        {activeView === 'inbox' ? 'Official Inbox' : 'Sent Dispatches'}
                      </h3>
                      {isAdmin && (
                        <div className="flex items-center gap-2 text-xs">
                          <span className="text-stone-500">Acting desk:</span>
                          <select
                            value={activeFromEmail}
                            onChange={(e) => setSenderAlias(e.target.value)}
                            className="px-2.5 py-1.5 font-mono text-xs bg-[#FAF9F6] border border-stone-300 rounded-md"
                          >
                            {directory
                              .filter((d) => d.active)
                              .map((d) => (
                                <option key={d.id} value={d.email}>
                                  {d.email}
                                </option>
                              ))}
                          </select>
                        </div>
                      )}
                    </div>

                    {selectedMessage ? (
                      <div className="bg-[#FAF9F6] border border-stone-200 rounded-lg p-5 sm:p-6 space-y-4">
                        <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-stone-200">
                          <div>
                            <button
                              type="button"
                              onClick={() => setSelectedMessage(null)}
                              className="text-xs font-semibold text-[#1B4332] hover:underline mb-2 cursor-pointer"
                            >
                              ← Back to {activeView === 'inbox' ? 'Inbox' : 'Sent'}
                            </button>
                            <h4 className="font-display text-2xl font-semibold text-[#080D1B]">
                              {selectedMessage.subject}
                            </h4>
                            <p className="text-xs text-stone-600 mt-1">
                              From:{' '}
                              <span className="font-semibold text-[#080D1B]">
                                {selectedMessage.fromName}
                              </span>{' '}
                              <span className="font-mono">&lt;{selectedMessage.fromEmail}&gt;</span>
                            </p>
                            <p className="text-xs text-stone-600">
                              To:{' '}
                              <span className="font-mono">{selectedMessage.toEmail}</span> ·{' '}
                              {selectedMessage.createdAtText}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => void handleToggleStar(selectedMessage)}
                              className="p-2 border border-stone-300 rounded-md bg-white hover:bg-stone-50 cursor-pointer"
                              aria-label="Toggle star"
                            >
                              <Star
                                className={`w-4 h-4 ${
                                  selectedMessage.starred
                                    ? 'fill-[#B58938] text-[#B58938]'
                                    : 'text-stone-400'
                                }`}
                              />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleReplyToMessage(selectedMessage)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#080D1B] hover:bg-[#162038] rounded-md cursor-pointer"
                            >
                              <Reply className="w-3.5 h-3.5" />
                              <span>Reply</span>
                            </button>
                            {isAdmin && (
                              <button
                                type="button"
                                onClick={async () => {
                                  await deleteStaffMessage(selectedMessage.id);
                                  setMessages((prev) =>
                                    prev.filter((m) => m.id !== selectedMessage.id)
                                  );
                                  setSelectedMessage(null);
                                }}
                                className="p-2 text-red-700 border border-red-200 bg-red-50 rounded-md cursor-pointer"
                                aria-label="Delete message"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="text-sm text-stone-800 leading-relaxed whitespace-pre-wrap">
                          {selectedMessage.body}
                        </div>
                      </div>
                    ) : (
                      <div className="divide-y divide-stone-200 border border-stone-200 rounded-lg overflow-hidden">
                        {(activeView === 'inbox' ? inboxMessages : sentMessages).length === 0 ? (
                          <div className="p-10 text-center text-sm text-stone-500">
                            No messages in {activeView === 'inbox' ? 'Inbox' : 'Sent'} yet. Use{' '}
                            <strong>Compose Staff Mail</strong> to send an official message between{' '}
                            <span className="font-mono">@{STAFF_DOMAIN}</span> accounts.
                          </div>
                        ) : (
                          (activeView === 'inbox' ? inboxMessages : sentMessages).map((msg) => (
                            <div
                              key={msg.id}
                              className={`p-4 flex items-start justify-between gap-4 hover:bg-[#FAF9F6] transition-colors ${
                                !msg.readByRecipient && activeView === 'inbox'
                                  ? 'bg-[#FAF9F6] font-semibold'
                                  : 'bg-white'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => void handleOpenMessage(msg)}
                                className="flex-1 text-left min-w-0 cursor-pointer"
                              >
                                <div className="flex flex-wrap items-center gap-2 text-xs">
                                  <span className="text-[#080D1B]">
                                    {activeView === 'inbox' ? msg.fromName : `To: ${msg.toName}`}
                                  </span>
                                  <span className="font-mono text-stone-500 truncate">
                                    ({activeView === 'inbox' ? msg.fromEmail : msg.toEmail})
                                  </span>
                                  {!msg.readByRecipient && activeView === 'inbox' && (
                                    <span className="font-mono text-[10px] text-[#1B4332] uppercase">
                                      · Unread
                                    </span>
                                  )}
                                </div>
                                <p className="text-sm text-[#080D1B] truncate mt-1">
                                  {msg.subject}
                                </p>
                                <p className="text-xs text-stone-500 truncate mt-0.5 font-normal">
                                  {msg.body}
                                </p>
                              </button>
                              <div className="flex flex-col items-end gap-1.5 shrink-0">
                                <span className="font-mono text-[11px] text-stone-500 tabular-nums">
                                  {msg.createdAtText}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => void handleToggleStar(msg)}
                                  className="cursor-pointer"
                                  aria-label="Star email"
                                >
                                  <Star
                                    className={`w-4 h-4 ${
                                      msg.starred
                                        ? 'fill-[#B58938] text-[#B58938]'
                                        : 'text-stone-300'
                                    }`}
                                  />
                                </button>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* COMPOSE */}
                {activeView === 'compose' && (
                  <form onSubmit={handleSendMail} className="max-w-2xl space-y-4">
                    <div className="pb-3 border-b border-stone-200">
                      <h3 className="font-display text-2xl font-semibold text-[#080D1B]">
                        New Official Message
                      </h3>
                      <p className="text-xs text-stone-500">
                        Dispatch internal correspondence across Neworth Prime divisions.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-stone-700 mb-1">
                          From Official Address
                        </label>
                        {isAdmin ? (
                          <select
                            value={activeFromEmail}
                            onChange={(e) => setSenderAlias(e.target.value)}
                            className="w-full px-3 py-2 text-xs font-mono bg-[#FAF9F6] border border-stone-300 rounded-md"
                          >
                            {directory
                              .filter((d) => d.active)
                              .map((d) => (
                                <option key={d.id} value={d.email}>
                                  {d.email} ({d.displayName})
                                </option>
                              ))}
                          </select>
                        ) : (
                          <input
                            type="text"
                            readOnly
                            value={activeFromEmail}
                            className="w-full px-3 py-2 text-xs font-mono bg-stone-100 border border-stone-300 rounded-md text-stone-700"
                          />
                        )}
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-stone-700 mb-1">
                          To (@{STAFF_DOMAIN})
                        </label>
                        <select
                          value={
                            directory.some((d) => d.email === toEmail) ? toEmail : '__custom__'
                          }
                          onChange={(e) => {
                            if (e.target.value !== '__custom__') setToEmail(e.target.value);
                          }}
                          className="w-full px-3 py-2 text-xs font-mono bg-[#FAF9F6] border border-stone-300 rounded-md"
                        >
                          {directory
                            .filter((d) => d.active)
                            .map((d) => (
                              <option key={d.id} value={d.email}>
                                {d.email} — {d.displayName}
                              </option>
                            ))}
                          <option value="__custom__">Custom @{STAFF_DOMAIN} address...</option>
                        </select>
                        <input
                          type="email"
                          required
                          value={toEmail}
                          onChange={(e) => setToEmail(e.target.value)}
                          placeholder={`name@${STAFF_DOMAIN}`}
                          className="mt-1.5 w-full px-3 py-1.5 text-xs font-mono bg-white border border-stone-300 rounded-md"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">
                        Subject *
                      </label>
                      <input
                        type="text"
                        required
                        value={subject}
                        onChange={(e) => setSubject(e.target.value)}
                        placeholder="e.g. Pineapple Harvest Dispatch Schedule – Agona Asafo Odumase"
                        className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-md"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">
                        Message Body *
                      </label>
                      <textarea
                        rows={7}
                        required
                        value={body}
                        onChange={(e) => setBody(e.target.value)}
                        placeholder="Write your corporate message..."
                        className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-md"
                      />
                    </div>

                    {/* Signature Preview */}
                    <div className="p-3.5 bg-[#FAF9F6] border border-stone-200 rounded-md text-xs text-stone-600">
                      <p className="font-semibold text-[#080D1B]">
                        {activeFromEntry?.displayName} · {activeFromEntry?.title}
                      </p>
                      <p>
                        {siteSettings.companyName} · {siteSettings.registeredAddress}
                      </p>
                      <p className="font-mono text-[11px] text-stone-500 mt-0.5">
                        {activeFromEntry?.email} · {siteSettings.primaryPhoneDisplay}
                      </p>
                    </div>

                    <div className="flex justify-end gap-3">
                      <button
                        type="submit"
                        disabled={sending}
                        className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#1B4332] hover:bg-[#143326] rounded-md cursor-pointer disabled:opacity-50"
                      >
                        <Send className="w-4 h-4" />
                        <span>{sending ? 'Sending...' : 'Send Official Mail'}</span>
                      </button>
                    </div>
                  </form>
                )}

                {/* DIRECTORY & ADMIN ACCOUNT PROVISIONING BY DESIGNATION */}
                {activeView === 'directory' && (
                  <StaffAccountsManager
                    user={user}
                    isAdmin={isAdmin}
                    accounts={isAdmin ? adminAccounts : directory}
                    onRefresh={refreshPortalData}
                    onSelectRecipient={(email) => {
                      setToEmail(email);
                      setActiveView('compose');
                    }}
                  />
                )}

                {/* ADMIN CLIENT ENQUIRIES ROUTING */}
                {activeView === 'admin-enquiries' && isAdmin && (
                  <div className="space-y-4">
                    <div className="pb-3 border-b border-stone-200">
                      <h3 className="font-display text-2xl font-semibold text-[#080D1B]">
                        Website Enquiries Routing
                      </h3>
                      <p className="text-xs text-stone-600">
                        Forward public website customer enquiries directly to any division&apos;s{' '}
                        <span className="font-mono">@{STAFF_DOMAIN}</span> staff desk.
                      </p>
                    </div>

                    {inquiries.length === 0 ? (
                      <p className="text-sm text-stone-500">
                        No public website enquiries submitted yet.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {inquiries.map((inq) => (
                          <div
                            key={inq.id}
                            className="bg-[#FAF9F6] border border-stone-200 rounded-lg p-4 space-y-2"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div>
                                <p className="text-sm font-semibold text-[#080D1B]">
                                  {inq.name}{' '}
                                  {inq.organization && (
                                    <span className="font-normal text-stone-600">
                                      · {inq.organization}
                                    </span>
                                  )}
                                </p>
                                <p className="text-xs font-mono text-stone-500">
                                  {inq.division} · {inq.contact} · {inq.createdAtText}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleForwardInquiryToStaff(inq)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#1B4332] hover:bg-[#143326] rounded-md cursor-pointer"
                              >
                                <Send className="w-3.5 h-3.5" />
                                <span>Route to Staff Desk</span>
                              </button>
                            </div>
                            <p className="text-sm text-stone-700">{inq.message}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
