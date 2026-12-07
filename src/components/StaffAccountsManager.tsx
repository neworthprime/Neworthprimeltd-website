import { FormEvent, useState } from 'react';
import {
  Briefcase,
  Check,
  Edit3,
  Plus,
  Send,
  ShieldCheck,
  Trash2,
  UserCheck,
} from 'lucide-react';
import {
  DESIGNATION_PRESETS,
  STAFF_DOMAIN,
  StaffAccount,
  StaffAccountWritePayload,
} from '../data/companyData';
import {
  AuthUser,
  buildOfficialEmail,
  deleteStaffAccount,
  sanitizeStaffHandle,
  saveStaffAccount,
  suggestHandleFromDesignation,
  suggestHandleFromName,
} from '../services/siteContentService';

interface StaffAccountsManagerProps {
  user: AuthUser | null;
  isAdmin: boolean;
  accounts: StaffAccount[];
  onRefresh: () => Promise<void>;
  onSelectRecipient?: (email: string) => void;
  compact?: boolean;
}

const DIVISION_OPTIONS = [
  'Executive Office',
  'Corporate Governance & Legal',
  'Headquarters · Dansoman',
  'Finance & Administration',
  'Cake Farms',
  'Eulogia Transport & Logistics',
  'Doxa Prime Stores',
  'Doxa Essentials',
];

export function StaffAccountsManager({
  user,
  isAdmin,
  accounts,
  onRefresh,
  onSelectRecipient,
  compact = false,
}: StaffAccountsManagerProps) {
  const [editingAccount, setEditingAccount] = useState<StaffAccountWritePayload | null>(null);
  const [selectedPreset, setSelectedPreset] = useState<string>(DESIGNATION_PRESETS[6].designation);
  const [namingConvention, setNamingConvention] = useState<'designation' | 'name'>('designation');
  const [manualHandleOverride, setManualHandleOverride] = useState(false);
  const [saving, setSaving] = useState(false);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const showBanner = (type: 'success' | 'error', text: string) => {
    setBanner({ type, text });
    window.setTimeout(() => setBanner(null), 5000);
  };

  const openCreateByDesignation = () => {
    const initialPreset = DESIGNATION_PRESETS[6]; // Farm Estate Manager default
    setSelectedPreset(initialPreset.designation);
    setNamingConvention('designation');
    setManualHandleOverride(false);
    setEditingAccount({
      id: '',
      handle: initialPreset.defaultHandle,
      email: buildOfficialEmail(initialPreset.defaultHandle),
      displayName: '',
      title: initialPreset.designation,
      division: initialPreset.division,
      password: '',
      active: true,
    });
  };

  const openEditAssignment = (entry: StaffAccount) => {
    const matchingPreset = DESIGNATION_PRESETS.find(
      (p) => p.designation.toLowerCase() === entry.title.toLowerCase()
    );
    setSelectedPreset(matchingPreset ? matchingPreset.designation : '__custom__');
    setNamingConvention('designation');
    setManualHandleOverride(true);
    setEditingAccount({
      id: entry.id,
      handle: entry.handle,
      email: entry.email,
      displayName: entry.displayName,
      title: entry.title,
      division: entry.division,
      active: entry.active,
      password: '',
    });
  };

  const handlePresetChange = (presetDesignation: string) => {
    setSelectedPreset(presetDesignation);
    if (!editingAccount) return;

    if (presetDesignation === '__custom__') {
      setManualHandleOverride(false);
      return;
    }

    const found = DESIGNATION_PRESETS.find((p) => p.designation === presetDesignation);
    if (!found) return;

    const nextHandle =
      !manualHandleOverride && namingConvention === 'designation'
        ? found.defaultHandle
        : editingAccount.handle;

    setEditingAccount({
      ...editingAccount,
      title: found.designation,
      division: found.division,
      handle: nextHandle,
      email: buildOfficialEmail(nextHandle),
    });
  };

  const handleTitleChange = (nextTitle: string) => {
    if (!editingAccount) return;
    let nextHandle = editingAccount.handle;
    if (!manualHandleOverride && namingConvention === 'designation') {
      nextHandle = suggestHandleFromDesignation(nextTitle);
    }
    setEditingAccount({
      ...editingAccount,
      title: nextTitle,
      handle: nextHandle,
      email: buildOfficialEmail(nextHandle),
    });
  };

  const handleOfficialNameChange = (nextName: string) => {
    if (!editingAccount) return;
    let nextHandle = editingAccount.handle;
    if (!manualHandleOverride && namingConvention === 'name') {
      nextHandle = suggestHandleFromName(nextName);
    }
    setEditingAccount({
      ...editingAccount,
      displayName: nextName,
      handle: nextHandle,
      email: buildOfficialEmail(nextHandle),
    });
  };

  const applyHandleConvention = (mode: 'designation' | 'name') => {
    if (!editingAccount) return;
    setNamingConvention(mode);
    setManualHandleOverride(false);
    const suggested =
      mode === 'designation'
        ? suggestHandleFromDesignation(editingAccount.title)
        : suggestHandleFromName(editingAccount.displayName);
    setEditingAccount({
      ...editingAccount,
      handle: suggested,
      email: buildOfficialEmail(suggested),
    });
  };

  const handleSaveAccountForm = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user || !isAdmin || !editingAccount) return;

    const cleanHandle = sanitizeStaffHandle(editingAccount.handle || editingAccount.email);
    const cleanTitle = editingAccount.title.trim();
    const cleanName = editingAccount.displayName.trim();
    const rawPassword = editingAccount.password || '';

    if (cleanHandle.length < 2) {
      showBanner('error', `Enter a valid email handle (at least 2 characters before @${STAFF_DOMAIN}).`);
      return;
    }
    if (cleanTitle.length < 2) {
      showBanner('error', 'Enter the official designation / office title (at least 2 characters).');
      return;
    }
    if (cleanName.length < 2) {
      showBanner('error', 'Enter the assigned official’s full name or desk name.');
      return;
    }
    if (rawPassword && rawPassword.length < 8) {
      showBanner('error', 'Staff mailbox password must be at least 8 characters long.');
      return;
    }

    const accountId =
      editingAccount.id ||
      `${cleanHandle.replace(/[^a-z0-9_-]/g, '-')}-${Date.now().toString(36).slice(-4)}`;

    const payload: StaffAccountWritePayload = {
      id: accountId,
      handle: cleanHandle,
      email: buildOfficialEmail(cleanHandle),
      displayName: cleanName,
      title: cleanTitle,
      division: editingAccount.division || 'Headquarters · Dansoman',
      active: editingAccount.active,
      ...(rawPassword ? { password: rawPassword } : {}),
    };

    setSaving(true);
    try {
      await saveStaffAccount(payload);
      setEditingAccount(null);
      showBanner(
        'success',
        `${payload.email} assigned to ${payload.displayName} (${payload.title}).`
      );
      await onRefresh();
    } catch {
      showBanner('error', 'Unable to save official email assignment. Verify admin permissions.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (entry: StaffAccount) => {
    if (!isAdmin) return;
    try {
      await deleteStaffAccount(entry.id);
      showBanner('success', `Removed ${entry.email} (${entry.title}) from company directory.`);
      await onRefresh();
    } catch (err) {
      showBanner('error', err instanceof Error ? err.message : 'Could not delete staff email account.');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-stone-200">
        <div>
          <h3 className="font-display text-2xl font-semibold text-[#080D1B]">
            @{STAFF_DOMAIN} Designation Emails &amp; Directory
          </h3>
          <p className="text-xs text-stone-600">
            {isAdmin
              ? 'Create official mailboxes by designation and set each official’s @neworthprimeltd.com access password.'
              : 'Active company email handles across executive governance and all four operating divisions.'}
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={openCreateByDesignation}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#1B4332] hover:bg-[#143326] rounded-md cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create &amp; Assign Designation Email</span>
          </button>
        )}
      </div>

      {banner && (
        <div
          role="status"
          className={`px-4 py-2.5 text-xs font-medium rounded-md border flex items-center gap-2 ${
            banner.type === 'success'
              ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
              : 'bg-red-50 text-red-900 border-red-200'
          }`}
        >
          <Check className="w-4 h-4 shrink-0" />
          <span>{banner.text}</span>
        </div>
      )}

      {/* Admin Designation-Based Creation & Assignment Form */}
      {isAdmin && editingAccount && (
        <form
          onSubmit={handleSaveAccountForm}
          className="bg-[#FAF9F6] border border-stone-300 rounded-lg p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-stone-200">
            <div className="flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-[#B58938]" />
              <h4 className="font-display text-xl font-semibold text-[#080D1B]">
                {editingAccount.id
                  ? `Assign / Update Designation Email (${editingAccount.email})`
                  : `Create & Assign Official @${STAFF_DOMAIN} Email`}
              </h4>
            </div>
            <button
              type="button"
              onClick={() => setEditingAccount(null)}
              className="text-xs font-medium text-stone-500 hover:text-[#080D1B] cursor-pointer"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Step 1: Select Designation Preset */}
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                1. Official Designation Preset
              </label>
              <select
                value={selectedPreset}
                onChange={(e) => handlePresetChange(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-white border border-stone-300 rounded-md"
              >
                {DESIGNATION_PRESETS.map((preset) => (
                  <option key={preset.designation} value={preset.designation}>
                    {preset.designation} ({preset.defaultHandle}@{STAFF_DOMAIN})
                  </option>
                ))}
                <option value="__custom__">Custom Designation...</option>
              </select>
            </div>

            {/* Division */}
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                2. Assigned Division *
              </label>
              <select
                value={editingAccount.division}
                onChange={(e) =>
                  setEditingAccount({ ...editingAccount, division: e.target.value })
                }
                className="w-full px-3 py-2 text-xs bg-white border border-stone-300 rounded-md"
              >
                {DIVISION_OPTIONS.map((div) => (
                  <option key={div} value={div}>
                    {div}
                  </option>
                ))}
              </select>
            </div>

            {/* Editable Designation / Role Title */}
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Designation / Official Title *
              </label>
              <input
                type="text"
                required
                value={editingAccount.title}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder="e.g. Farm Estate Manager"
                className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-md"
              />
            </div>

            {/* Assigned Official Full Name */}
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Assigned Official&apos;s Full Name *
              </label>
              <input
                type="text"
                required
                value={editingAccount.displayName}
                onChange={(e) => handleOfficialNameChange(e.target.value)}
                placeholder="e.g. Kwame Mensah"
                className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-md"
              />
            </div>

            {/* Email Handle + Naming Convention Helper */}
            <div className="sm:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                <label className="block text-xs font-semibold text-stone-700">
                  Official Company Email Address *
                </label>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => applyHandleConvention('designation')}
                    className={`px-2.5 py-1 text-[11px] font-semibold rounded border cursor-pointer ${
                      namingConvention === 'designation'
                        ? 'bg-[#080D1B] text-white border-[#080D1B]'
                        : 'bg-white text-stone-700 border-stone-300 hover:border-[#080D1B]'
                    }`}
                  >
                    Use Designation Handle
                  </button>
                  <button
                    type="button"
                    onClick={() => applyHandleConvention('name')}
                    className={`px-2.5 py-1 text-[11px] font-semibold rounded border cursor-pointer ${
                      namingConvention === 'name'
                        ? 'bg-[#080D1B] text-white border-[#080D1B]'
                        : 'bg-white text-stone-700 border-stone-300 hover:border-[#080D1B]'
                    }`}
                  >
                    Use Name Handle
                  </button>
                </div>
              </div>
              <div className="flex items-center">
                <input
                  type="text"
                  required
                  value={editingAccount.handle}
                  onChange={(e) => {
                    setManualHandleOverride(true);
                    const nextHandle = sanitizeStaffHandle(e.target.value);
                    setEditingAccount({
                      ...editingAccount,
                      handle: nextHandle,
                      email: buildOfficialEmail(nextHandle),
                    });
                  }}
                  placeholder="e.g. farm.manager"
                  className="w-full px-3 py-2 text-xs font-mono bg-white border border-stone-300 rounded-l-md"
                />
                <span className="px-3 py-2 text-xs font-mono bg-stone-200 border border-l-0 border-stone-300 rounded-r-md text-stone-700 shrink-0">
                  @{STAFF_DOMAIN}
                </span>
              </div>
              <p className="text-[11px] text-stone-500 mt-1">
                Active address:{' '}
                <span className="font-mono font-semibold text-[#1B4332]">
                  {buildOfficialEmail(editingAccount.handle)}
                </span>
              </p>
            </div>

            {/* Staff Portal Password Assignment */}
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Staff Mailbox Sign-In Password (for @{STAFF_DOMAIN} portal access)
              </label>
              <input
                type="password"
                value={editingAccount.password || ''}
                onChange={(e) =>
                  setEditingAccount({
                    ...editingAccount,
                    password: e.target.value,
                  })
                }
                placeholder={
                  editingAccount.id
                    ? 'Leave blank to keep existing password, or enter new password (min 8 chars)'
                    : 'Set initial password (minimum 8 characters)'
                }
                className="w-full px-3 py-2 text-xs font-mono bg-white border border-stone-300 rounded-md"
              />
              <p className="text-[11px] text-stone-500 mt-1">
                The assigned official signs directly into{' '}
                <span className="font-mono">{buildOfficialEmail(editingAccount.handle)}</span> using
                this password inside Staff Mail. Note: staff mailboxes cannot edit website content or
                upload farm photos.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-stone-200">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-stone-700 cursor-pointer">
              <input
                type="checkbox"
                checked={editingAccount.active}
                onChange={(e) =>
                  setEditingAccount({ ...editingAccount, active: e.target.checked })
                }
              />
              <span>Mailbox Active</span>
            </label>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#080D1B] hover:bg-[#162038] rounded-md cursor-pointer disabled:opacity-50"
            >
              <UserCheck className="w-3.5 h-3.5 text-[#D4AA54]" />
              <span>
                {saving
                  ? 'Saving Assignment...'
                  : editingAccount.id
                  ? 'Update Official Assignment'
                  : 'Create & Assign Email'}
              </span>
            </button>
          </div>
        </form>
      )}

      {/* Officials Directory Cards */}
      <div className={`grid gap-4 ${compact ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'}`}>
        {accounts.map((entry) => (
          <div
            key={entry.id}
            className="bg-[#FAF9F6] border border-stone-200 rounded-lg p-4 flex flex-col justify-between gap-3"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[11px] font-mono text-[#B58938] truncate">
                    {entry.title} · {entry.division}
                  </p>
                  <h4 className="font-display text-xl font-semibold text-[#080D1B] leading-snug mt-0.5">
                    {entry.displayName}
                  </h4>
                </div>
                <span
                  className={`text-[11px] font-mono shrink-0 ${
                    entry.active ? 'text-[#1B4332]' : 'text-stone-400'
                  }`}
                >
                  {entry.active ? 'Active' : 'Paused'}
                </span>
              </div>

              <p className="font-mono text-xs font-medium text-[#080D1B] mt-2 break-all">
                {entry.email}
              </p>

              {isAdmin && (
                <p className="text-[11px] text-stone-500 mt-1">
                  Portal Access:{' '}
                  {entry.hasPassword ? (
                    <span className="font-mono text-[#1B4332]">Password Configured</span>
                  ) : (
                    <span className="italic text-stone-400">Desk created (set password to activate login)</span>
                  )}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-stone-200">
              {onSelectRecipient ? (
                <button
                  type="button"
                  onClick={() => onSelectRecipient(entry.email)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B4332] hover:underline cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Message</span>
                </button>
              ) : (
                <span className="inline-flex items-center gap-1 text-[11px] text-stone-500">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#1B4332]" />
                  <span>@{STAFF_DOMAIN}</span>
                </span>
              )}

              {isAdmin && (
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => openEditAssignment(entry)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#080D1B] hover:underline cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Assign / Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(entry)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-red-700 hover:underline cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Domain DNS / External Routing Guidance */}
      <div className="bg-[#080D1B] text-stone-200 rounded-lg p-5 space-y-2 text-xs leading-relaxed">
        <p className="font-mono text-[#D4AA54]">
          EXTERNAL INTERNET EMAIL DELIVERY FOR @{STAFF_DOMAIN}
        </p>
        <p>
          All designation accounts created above operate immediately for official company messaging
          inside this portal. To also receive and send external internet mail at{' '}
          <span className="font-mono">@{STAFF_DOMAIN}</span>, configure MX, SPF, and DKIM DNS
          records at your domain registrar using Zoho Mail, Microsoft 365, or corporate mail hosting
          for <span className="font-mono">neworthprimeltd.com</span>.
        </p>
      </div>
    </div>
  );
}
