import { ChangeEvent, FormEvent, useCallback, useEffect, useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  Download,
  FileText,
  Inbox,
  KeyRound,
  LogOut,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { generateSiteBuilderCode, generateSiteBuilderDoc } from '../utils/siteBuilderExport';
import {
  ADMIN_USERNAME,
  AVAILABLE_ASSET_PRESETS,
  DEFAULT_DIVISIONS,
  DEFAULT_FARM_ACTIVITIES,
  DEFAULT_SITE_SETTINGS,
  DEFAULT_STAFF_ACCOUNTS,
  DivisionItem,
  FarmActivityPost,
  InquiryRecord,
  isSafeAssetUrl,
  SiteSettingsData,
  StaffAccount,
} from '../data/companyData';
import {
  AuthUser,
  changeAdminPassword,
  deleteDivisionFromCloud,
  deleteInquiry,
  loadAdminInquiries,
  loadAllStaffAccountsForAdmin,
  publishFullSiteToCloud,
  saveDivisionToCloud,
  saveSiteSettingsToCloud,
  updateInquiryStatus,
} from '../services/siteContentService';
import { AdminAuthPanel } from './AdminAuthPanel';
import { StaffAccountsManager } from './StaffAccountsManager';

interface SiteEditorDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  user: AuthUser | null;
  isAdmin: boolean;
  onAuthenticated: (user: AuthUser) => void;
  onSignOut: () => void;
  siteSettings: SiteSettingsData;
  divisions: DivisionItem[];
  farmPosts?: FarmActivityPost[];
  onApplyLocalUpdate: (settings: SiteSettingsData, divisions: DivisionItem[]) => void;
}

type EditorTab = 'identity' | 'divisions' | 'governance' | 'staff' | 'inquiries' | 'builder';

export function SiteEditorDrawer({
  isOpen,
  onClose,
  user,
  isAdmin,
  onAuthenticated,
  onSignOut,
  siteSettings,
  divisions,
  farmPosts = DEFAULT_FARM_ACTIVITIES,
  onApplyLocalUpdate,
}: SiteEditorDrawerProps) {
  const [activeTab, setActiveTab] = useState<EditorTab>('identity');
  const [draftSettings, setDraftSettings] = useState<SiteSettingsData>(siteSettings);
  const [draftDivisions, setDraftDivisions] = useState<DivisionItem[]>(divisions);
  const [selectedDivisionId, setSelectedDivisionId] = useState<string>(divisions[0]?.id || '');
  const [inquiries, setInquiries] = useState<InquiryRecord[]>([]);
  const [loadingInquiries, setLoadingInquiries] = useState(false);
  const [staffAccounts, setStaffAccounts] = useState<StaffAccount[]>(DEFAULT_STAFF_ACCOUNTS);
  const [loadingStaff, setLoadingStaff] = useState(false);
  const [saving, setSaving] = useState(false);
  const [assetBaseUrl, setAssetBaseUrl] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.origin : ''
  );
  const [exportMode, setExportMode] = useState<'embed' | 'standalone'>('embed');
  const [copiedScript, setCopiedScript] = useState(false);
  const [currentAdminPw, setCurrentAdminPw] = useState('');
  const [newAdminPw, setNewAdminPw] = useState('');
  const [confirmNewAdminPw, setConfirmNewAdminPw] = useState('');
  const [changingPw, setChangingPw] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  useEffect(() => {
    setDraftSettings(siteSettings);
  }, [siteSettings]);

  useEffect(() => {
    setDraftDivisions(divisions);
    if (divisions.length > 0 && !divisions.some((d) => d.id === selectedDivisionId)) {
      setSelectedDivisionId(divisions[0].id);
    }
  }, [divisions, selectedDivisionId]);

  const refreshStaffAccounts = useCallback(async () => {
    if (!user || !isAdmin) return;
    setLoadingStaff(true);
    try {
      const rows = await loadAllStaffAccountsForAdmin();
      if (rows.length > 0) {
        setStaffAccounts(rows);
      }
    } catch {
      setFeedback({ type: 'error', text: 'Unable to load official staff email accounts.' });
    } finally {
      setLoadingStaff(false);
    }
  }, [user, isAdmin]);

  useEffect(() => {
    if (isOpen && activeTab === 'inquiries' && isAdmin) {
      setLoadingInquiries(true);
      loadAdminInquiries()
        .then((rows) => setInquiries(rows))
        .catch(() => {
          setFeedback({ type: 'error', text: 'Unable to load customer enquiries.' });
        })
        .finally(() => setLoadingInquiries(false));
    }
    if (isOpen && activeTab === 'staff' && isAdmin) {
      void refreshStaffAccounts();
    }
  }, [isOpen, activeTab, isAdmin, refreshStaffAccounts]);

  if (!isOpen) return null;

  const activeDivision =
    draftDivisions.find((d) => d.id === selectedDivisionId) || draftDivisions[0];

  const showToast = (type: 'success' | 'error', text: string) => {
    setFeedback({ type, text });
    window.setTimeout(() => setFeedback(null), 4500);
  };

  const handleSaveSettings = async () => {
    if (!user || !isAdmin) {
      showToast('error', 'Only the verified site Administrator can publish site changes.');
      return;
    }

    setSaving(true);
    try {
      await saveSiteSettingsToCloud(draftSettings);
      onApplyLocalUpdate(draftSettings, draftDivisions);
      showToast('success', 'Site settings published live.');
    } catch {
      showToast('error', 'Failed to publish site settings. Please verify your admin sign-in.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveCurrentDivision = async () => {
    if (!activeDivision) return;
    if (!user || !isAdmin) {
      showToast('error', 'Only the verified site Administrator can modify divisions.');
      return;
    }

    setSaving(true);
    try {
      await saveDivisionToCloud(activeDivision);
      onApplyLocalUpdate(draftSettings, draftDivisions);
      showToast('success', `${activeDivision.name} published live.`);
    } catch {
      showToast('error', 'Failed to save division updates.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddDivision = () => {
    if (!user || !isAdmin) {
      showToast('error', 'Only the verified site Administrator can add divisions.');
      return;
    }
    const nextNumber = draftDivisions.length + 1;
    const paddedIndex = nextNumber < 10 ? `0${nextNumber}` : String(nextNumber);
    const newId = `division-${Date.now()}`;
    const newDiv: DivisionItem = {
      id: newId,
      order: nextNumber,
      index: paddedIndex,
      name: 'New Business Division',
      shortName: 'New Division',
      sector: 'Commercial Operations',
      location: 'Greater Accra',
      region: 'Greater Accra, Ghana',
      tagline: 'Quality & Dependable Service.',
      logo: DEFAULT_SITE_SETTINGS.mainLogo,
      photo: DEFAULT_SITE_SETTINGS.heroPhoto,
      photoAlt: 'Neworth Prime Limited business division',
      summary: 'Describe this division’s operations, regional footprint, and customer value.',
      keyMetricLabel: 'Focus Area',
      keyMetricValue: 'Ghana Operations',
      capabilities: ['Core service delivery across Greater Accra and regional markets'],
    };
    const updated = [...draftDivisions, newDiv];
    setDraftDivisions(updated);
    setSelectedDivisionId(newId);
    onApplyLocalUpdate(draftSettings, updated);
  };

  const handleDeleteDivision = async (divisionId: string) => {
    if (!user || !isAdmin) {
      showToast('error', 'Only the verified site Administrator can remove divisions.');
      return;
    }
    if (draftDivisions.length <= 1) {
      showToast('error', 'At least one division must remain on the website.');
      return;
    }
    const updated = draftDivisions.filter((d) => d.id !== divisionId);
    setDraftDivisions(updated);
    setSelectedDivisionId(updated[0].id);
    onApplyLocalUpdate(draftSettings, updated);

    setSaving(true);
    try {
      await deleteDivisionFromCloud(divisionId);
      showToast('success', 'Division removed from live site.');
    } catch {
      showToast('error', 'Removed locally, but cloud deletion failed.');
    } finally {
      setSaving(false);
    }
  };

  const updateActiveDivision = (patch: Partial<DivisionItem>) => {
    if (!isAdmin || !activeDivision) return;
    setDraftDivisions((prev) =>
      prev.map((d) => (d.id === activeDivision.id ? { ...d, ...patch } : d))
    );
  };

  const handleExportJson = () => {
    if (!user || !isAdmin) return;
    const payload = JSON.stringify(
      { siteSettings: draftSettings, divisions: draftDivisions },
      null,
      2
    );
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `neworth-prime-site-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = (e: ChangeEvent<HTMLInputElement>) => {
    if (!user || !isAdmin) {
      showToast('error', 'Only the verified site Administrator can import site backups.');
      return;
    }
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (parsed.siteSettings && Array.isArray(parsed.divisions)) {
          setDraftSettings({ ...DEFAULT_SITE_SETTINGS, ...parsed.siteSettings });
          setDraftDivisions(parsed.divisions);
          onApplyLocalUpdate(
            { ...DEFAULT_SITE_SETTINGS, ...parsed.siteSettings },
            parsed.divisions
          );
          showToast('success', 'Backup imported. Click Save/Publish to push live.');
        } else {
          showToast('error', 'Invalid backup JSON format.');
        }
      } catch {
        showToast('error', 'Could not parse JSON backup file.');
      }
    };
    reader.readAsText(file);
  };

  const handlePublishAll = async () => {
    if (!user || !isAdmin) return;
    setSaving(true);
    try {
      await publishFullSiteToCloud(draftSettings, draftDivisions);
      onApplyLocalUpdate(draftSettings, draftDivisions);
      showToast('success', 'All sections and divisions published live.');
    } catch {
      showToast('error', 'Unable to publish full site content.');
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefaults = () => {
    if (!user || !isAdmin) {
      showToast('error', 'Only the verified site Administrator can restore site defaults.');
      return;
    }
    setDraftSettings(DEFAULT_SITE_SETTINGS);
    setDraftDivisions(DEFAULT_DIVISIONS);
    onApplyLocalUpdate(DEFAULT_SITE_SETTINGS, DEFAULT_DIVISIONS);
    showToast('success', 'Reset to default company profile. Click Publish All to push live.');
  };

  const handleChangeAdminPassword = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!isAdmin) return;
    if (newAdminPw.length < 8) {
      showToast('error', 'New password must be at least 8 characters long.');
      return;
    }
    if (newAdminPw !== confirmNewAdminPw) {
      showToast('error', 'New passwords do not match.');
      return;
    }
    setChangingPw(true);
    try {
      await changeAdminPassword(currentAdminPw, newAdminPw);
      setCurrentAdminPw('');
      setNewAdminPw('');
      setConfirmNewAdminPw('');
      showToast('success', 'Administrator password updated.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Unable to update password.');
    } finally {
      setChangingPw(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Neworth Prime Site Content Editor"
    >
      <div className="w-full max-w-2xl bg-[#FAF9F6] h-full flex flex-col border-l border-stone-300 shadow-2xl">
        {/* Top Editor Header */}
        <div className="px-6 py-4 bg-[#080D1B] text-white flex items-center justify-between gap-4 shrink-0">
          <div>
            <p className="font-mono text-[11px] text-[#D4AA54] tracking-wider">
              SITE CONTENT MANAGER
            </p>
            <h2 className="font-display text-2xl font-semibold text-white">
              Edit Neworth Prime Website
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close site editor"
            className="w-10 h-10 rounded-md bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Auth & Publish Status Bar */}
        <div className="px-6 py-3 bg-white border-b border-stone-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
          {user ? (
            <div className="flex items-center gap-3 text-xs">
              <span className="font-medium text-[#080D1B]">
                Signed in: {user.email}
              </span>
              <span className="text-stone-400">·</span>
              <span className={isAdmin ? 'font-semibold text-[#1B4332]' : 'text-amber-700'}>
                {isAdmin ? 'Verified Admin Editor' : `Requires ${ADMIN_USERNAME}`}
              </span>
            </div>
          ) : (
            <p className="text-xs text-stone-600">
              Sign in as <span className="font-mono font-medium">{ADMIN_USERNAME}</span> to manage site content.
            </p>
          )}

          {user && (
            <div className="flex items-center gap-2">
              {isAdmin && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={handlePublishAll}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#1B4332] hover:bg-[#143326] rounded-md cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{saving ? 'Publishing...' : 'Publish All'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-stone-700 bg-stone-100 hover:bg-stone-200 rounded-md cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>

        {/* Navigation Tabs (Admin Only) */}
        {isAdmin && (
          <div className="px-6 py-2.5 bg-[#F2EFE9] border-b border-stone-200 flex flex-wrap gap-1.5 shrink-0">
            {[
              { id: 'identity', label: 'Hero & Identity' },
              { id: 'divisions', label: `Divisions (${draftDivisions.length})` },
              { id: 'governance', label: 'Leadership & Security' },
              { id: 'staff', label: 'Staff Emails' },
              { id: 'inquiries', label: 'Enquiries & Backup' },
              { id: 'builder', label: 'Site Builder Script' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as EditorTab)}
                className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-[#080D1B] text-white'
                    : 'text-stone-700 hover:bg-white/70'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}

        {/* Feedback Banner */}
        {feedback && (
          <div
            role="status"
            className={`mx-6 mt-4 px-4 py-2.5 text-xs font-medium rounded-md border flex items-center gap-2 shrink-0 ${
              feedback.type === 'success'
                ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                : 'bg-red-50 text-red-900 border-red-200'
            }`}
          >
            <Check className="w-4 h-4 shrink-0" />
            <span>{feedback.text}</span>
          </div>
        )}

        {/* Scrollable Editor Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {!isAdmin ? (
            <div className="my-4 space-y-4">
              {user && (
                <div className="bg-amber-50 border border-amber-200 rounded-md p-4 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-900">
                  <span>
                    Signed in as <strong className="font-mono">{user.email}</strong> (staff mailbox).
                    Switch to <strong className="font-mono">{ADMIN_USERNAME}</strong> to edit site content.
                  </span>
                  <button
                    type="button"
                    onClick={onSignOut}
                    className="px-3 py-1.5 font-semibold bg-white border border-amber-300 rounded-md hover:bg-amber-100 cursor-pointer"
                  >
                    Sign Out
                  </button>
                </div>
              )}
              <AdminAuthPanel onAuthenticated={onAuthenticated} />
            </div>
          ) : (
            <>
              {activeTab === 'identity' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Company Full Name
                  </label>
                  <input
                    type="text"
                    value={draftSettings.companyName}
                    onChange={(e) =>
                      setDraftSettings({ ...draftSettings, companyName: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Navbar Brand Wordmark
                  </label>
                  <input
                    type="text"
                    value={draftSettings.shortName}
                    onChange={(e) =>
                      setDraftSettings({ ...draftSettings, shortName: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-md"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Welcome Greeting
                </label>
                <input
                  type="text"
                  value={draftSettings.welcomeGreeting}
                  onChange={(e) =>
                    setDraftSettings({ ...draftSettings, welcomeGreeting: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-md"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Hero Headline
                </label>
                <input
                  type="text"
                  value={draftSettings.heroHeadline}
                  onChange={(e) =>
                    setDraftSettings({ ...draftSettings, heroHeadline: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-md"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Hero Subheadline
                </label>
                <textarea
                  rows={3}
                  value={draftSettings.heroSubheadline}
                  onChange={(e) =>
                    setDraftSettings({ ...draftSettings, heroSubheadline: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-md"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Corporate Tagline
                </label>
                <input
                  type="text"
                  value={draftSettings.tagline}
                  onChange={(e) =>
                    setDraftSettings({ ...draftSettings, tagline: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-md"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Main Corporate Logo Path / HTTPS URL
                </label>
                <input
                  type="text"
                  value={draftSettings.mainLogo}
                  onChange={(e) =>
                    setDraftSettings({ ...draftSettings, mainLogo: e.target.value })
                  }
                  className="w-full px-3 py-2 text-xs font-mono bg-white border border-stone-300 rounded-md"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Hero Banner Image Path or HTTPS URL
                </label>
                <input
                  type="text"
                  value={draftSettings.heroPhoto}
                  onChange={(e) =>
                    setDraftSettings({ ...draftSettings, heroPhoto: e.target.value })
                  }
                  className="w-full px-3 py-2 text-xs font-mono bg-white border border-stone-300 rounded-md"
                />
                <select
                  value=""
                  onChange={(e) => {
                    if (e.target.value) {
                      setDraftSettings({ ...draftSettings, heroPhoto: e.target.value });
                    }
                  }}
                  className="mt-2 w-full px-3 py-2 text-xs bg-[#F2EFE9] border border-stone-300 rounded-md"
                >
                  <option value="">Choose from built-in Ghanaian image assets...</option>
                  {AVAILABLE_ASSET_PRESETS.map((asset) => (
                    <option key={asset.url} value={asset.url}>
                      {asset.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Farm Acreage Stat Label
                  </label>
                  <input
                    type="text"
                    value={draftSettings.estateAcreageLabel}
                    onChange={(e) =>
                      setDraftSettings({ ...draftSettings, estateAcreageLabel: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Farm Acreage Stat Caption
                  </label>
                  <input
                    type="text"
                    value={draftSettings.estateAcreageDesc}
                    onChange={(e) =>
                      setDraftSettings({ ...draftSettings, estateAcreageDesc: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-md"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Corporate Vision
                </label>
                <textarea
                  rows={2}
                  value={draftSettings.vision}
                  onChange={(e) =>
                    setDraftSettings({ ...draftSettings, vision: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-md"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Corporate Mission
                </label>
                <textarea
                  rows={2}
                  value={draftSettings.mission}
                  onChange={(e) =>
                    setDraftSettings({ ...draftSettings, mission: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-md"
                />
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSaveSettings}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#080D1B] hover:bg-[#162038] rounded-md cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  <span>Save &amp; Publish Identity</span>
                </button>
              </div>
            </div>
          )}

          {activeTab === 'divisions' && (
            <div className="space-y-5">
              {/* Division Selector + Add New */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-stone-200">
                <div className="flex flex-wrap gap-1.5">
                  {draftDivisions.map((div) => (
                    <button
                      key={div.id}
                      type="button"
                      onClick={() => setSelectedDivisionId(div.id)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                        activeDivision?.id === div.id
                          ? 'bg-[#080D1B] text-white'
                          : 'bg-white border border-stone-300 text-stone-700'
                      }`}
                    >
                      {div.index}. {div.shortName}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={handleAddDivision}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#1B4332] bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-md cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Division</span>
                </button>
              </div>

              {activeDivision && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">
                        Index
                      </label>
                      <input
                        type="text"
                        value={activeDivision.index}
                        onChange={(e) => updateActiveDivision({ index: e.target.value })}
                        className="w-full px-3 py-2 text-sm font-mono bg-white border border-stone-300 rounded-md"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">
                        Sort Order
                      </label>
                      <input
                        type="number"
                        value={activeDivision.order}
                        onChange={(e) =>
                          updateActiveDivision({ order: Number(e.target.value) || 1 })
                        }
                        className="w-full px-3 py-2 text-sm font-mono bg-white border border-stone-300 rounded-md"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">
                        Short Name
                      </label>
                      <input
                        type="text"
                        value={activeDivision.shortName}
                        onChange={(e) => updateActiveDivision({ shortName: e.target.value })}
                        className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-md"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">
                        Full Division Name
                      </label>
                      <input
                        type="text"
                        value={activeDivision.name}
                        onChange={(e) => updateActiveDivision({ name: e.target.value })}
                        className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-md"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">
                        Sector / Activity Heading
                      </label>
                      <input
                        type="text"
                        value={activeDivision.sector}
                        onChange={(e) => updateActiveDivision({ sector: e.target.value })}
                        className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-md"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">
                        Town / Area
                      </label>
                      <input
                        type="text"
                        value={activeDivision.location}
                        onChange={(e) => updateActiveDivision({ location: e.target.value })}
                        className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-md"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">
                        Region
                      </label>
                      <input
                        type="text"
                        value={activeDivision.region}
                        onChange={(e) => updateActiveDivision({ region: e.target.value })}
                        className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-md"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">
                      Division Tagline
                    </label>
                    <input
                      type="text"
                      value={activeDivision.tagline}
                      onChange={(e) => updateActiveDivision({ tagline: e.target.value })}
                      className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-md"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">
                      Description Summary
                    </label>
                    <textarea
                      rows={3}
                      value={activeDivision.summary}
                      onChange={(e) => updateActiveDivision({ summary: e.target.value })}
                      className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-md"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">
                        Key Metric Label
                      </label>
                      <input
                        type="text"
                        value={activeDivision.keyMetricLabel}
                        onChange={(e) => updateActiveDivision({ keyMetricLabel: e.target.value })}
                        className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-md"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">
                        Key Metric Value
                      </label>
                      <input
                        type="text"
                        value={activeDivision.keyMetricValue}
                        onChange={(e) => updateActiveDivision({ keyMetricValue: e.target.value })}
                        className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-md"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">
                        Logo Path / URL
                      </label>
                      <input
                        type="text"
                        value={activeDivision.logo}
                        onChange={(e) => updateActiveDivision({ logo: e.target.value })}
                        className="w-full px-3 py-2 text-xs font-mono bg-white border border-stone-300 rounded-md"
                      />
                      <select
                        value=""
                        onChange={(e) => {
                          if (e.target.value) updateActiveDivision({ logo: e.target.value });
                        }}
                        className="mt-1.5 w-full px-2.5 py-1.5 text-[11px] bg-[#F2EFE9] border border-stone-300 rounded-md"
                      >
                        <option value="">Choose built-in logo...</option>
                        {AVAILABLE_ASSET_PRESETS.map((asset) => (
                          <option key={`logo-${asset.url}`} value={asset.url}>
                            {asset.label}
                          </option>
                        ))}
                      </select>
                      {!isSafeAssetUrl(activeDivision.logo) && (
                        <p className="text-[11px] text-red-600 mt-1">
                          Enter a valid /local path or https:// URL.
                        </p>
                      )}
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">
                        Photo Path / URL
                      </label>
                      <input
                        type="text"
                        value={activeDivision.photo}
                        onChange={(e) => updateActiveDivision({ photo: e.target.value })}
                        className="w-full px-3 py-2 text-xs font-mono bg-white border border-stone-300 rounded-md"
                      />
                      <select
                        value=""
                        onChange={(e) => {
                          if (e.target.value) updateActiveDivision({ photo: e.target.value });
                        }}
                        className="mt-1.5 w-full px-2.5 py-1.5 text-[11px] bg-[#F2EFE9] border border-stone-300 rounded-md"
                      >
                        <option value="">Choose built-in photo...</option>
                        {AVAILABLE_ASSET_PRESETS.map((asset) => (
                          <option key={`photo-${asset.url}`} value={asset.url}>
                            {asset.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">
                      Capabilities &amp; Activities (one per line)
                    </label>
                    <textarea
                      rows={4}
                      value={activeDivision.capabilities.join('\n')}
                      onChange={(e) =>
                        updateActiveDivision({
                          capabilities: e.target.value.split('\n'),
                        })
                      }
                      className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-md"
                    />
                  </div>

                  <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => handleDeleteDivision(activeDivision.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 hover:bg-red-100 rounded-md cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove Division</span>
                    </button>

                    <button
                      type="button"
                      disabled={saving}
                      onClick={handleSaveCurrentDivision}
                      className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#080D1B] hover:bg-[#162038] rounded-md cursor-pointer disabled:opacity-50"
                    >
                      <Save className="w-4 h-4" />
                      <span>Save &amp; Publish Division</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'governance' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Primary Phone / WhatsApp (Display)
                  </label>
                  <input
                    type="text"
                    value={draftSettings.primaryPhoneDisplay}
                    onChange={(e) =>
                      setDraftSettings({
                        ...draftSettings,
                        primaryPhoneDisplay: e.target.value,
                        primaryPhoneRaw: e.target.value.replace(/[^\d]/g, ''),
                      })
                    }
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-stone-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Secondary Phone / WhatsApp (Display)
                  </label>
                  <input
                    type="text"
                    value={draftSettings.secondaryPhoneDisplay}
                    onChange={(e) =>
                      setDraftSettings({
                        ...draftSettings,
                        secondaryPhoneDisplay: e.target.value,
                        secondaryPhoneRaw: e.target.value.replace(/[^\d]/g, ''),
                      })
                    }
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-stone-300 rounded-md"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Corporate Email
                  </label>
                  <input
                    type="email"
                    value={draftSettings.email}
                    onChange={(e) =>
                      setDraftSettings({ ...draftSettings, email: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    GhanaPost Digital Address
                  </label>
                  <input
                    type="text"
                    value={draftSettings.digitalAddress}
                    onChange={(e) =>
                      setDraftSettings({ ...draftSettings, digitalAddress: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-stone-300 rounded-md"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Registered Office Address
                </label>
                <input
                  type="text"
                  value={draftSettings.registeredAddress}
                  onChange={(e) =>
                    setDraftSettings({ ...draftSettings, registeredAddress: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-md"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-stone-200">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Founder Name
                  </label>
                  <input
                    type="text"
                    value={draftSettings.founderName}
                    onChange={(e) =>
                      setDraftSettings({ ...draftSettings, founderName: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Founder Title
                  </label>
                  <input
                    type="text"
                    value={draftSettings.founderRole}
                    onChange={(e) =>
                      setDraftSettings({ ...draftSettings, founderRole: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-md"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Founder Bio
                </label>
                <textarea
                  rows={2}
                  value={draftSettings.founderBio}
                  onChange={(e) =>
                    setDraftSettings({ ...draftSettings, founderBio: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-md"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-stone-200">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Director &amp; Secretary Name
                  </label>
                  <input
                    type="text"
                    value={draftSettings.secretaryName}
                    onChange={(e) =>
                      setDraftSettings({ ...draftSettings, secretaryName: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Director &amp; Secretary Role
                  </label>
                  <input
                    type="text"
                    value={draftSettings.secretaryRole}
                    onChange={(e) =>
                      setDraftSettings({ ...draftSettings, secretaryRole: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-md"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Strategic Priorities (one per line)
                </label>
                <textarea
                  rows={4}
                  value={draftSettings.strategicPriorities.join('\n')}
                  onChange={(e) =>
                    setDraftSettings({
                      ...draftSettings,
                      strategicPriorities: e.target.value.split('\n'),
                    })
                  }
                  className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-md"
                />
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSaveSettings}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#080D1B] hover:bg-[#162038] rounded-md cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  <span>Save &amp; Publish Contact &amp; Governance</span>
                </button>
              </div>

              {/* Administrator Security & Password Change */}
              <form
                onSubmit={handleChangeAdminPassword}
                className="bg-white border border-stone-200 rounded-lg p-5 space-y-4 mt-4"
              >
                <div className="flex items-center gap-2 border-b border-stone-200 pb-3">
                  <KeyRound className="w-4 h-4 text-[#B58938]" />
                  <div>
                    <h3 className="font-display text-xl font-semibold text-[#080D1B]">
                      Administrator Password &amp; Recovery
                    </h3>
                    <p className="text-[11px] text-stone-500">
                      Username: <span className="font-mono">{ADMIN_USERNAME}</span> · Recovery:
                      SMS +233243002250 or Email charles.entsuah@live.com
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="password"
                    required
                    value={currentAdminPw}
                    onChange={(e) => setCurrentAdminPw(e.target.value)}
                    placeholder="Current password"
                    className="px-3 py-2 text-xs bg-[#FAF9F6] border border-stone-300 rounded-md"
                  />
                  <input
                    type="password"
                    required
                    value={newAdminPw}
                    onChange={(e) => setNewAdminPw(e.target.value)}
                    placeholder="New password (min 8 chars)"
                    className="px-3 py-2 text-xs bg-[#FAF9F6] border border-stone-300 rounded-md"
                  />
                  <input
                    type="password"
                    required
                    value={confirmNewAdminPw}
                    onChange={(e) => setConfirmNewAdminPw(e.target.value)}
                    placeholder="Confirm new password"
                    className="px-3 py-2 text-xs bg-[#FAF9F6] border border-stone-300 rounded-md"
                  />
                </div>
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={changingPw}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1B4332] hover:bg-[#143326] rounded-md cursor-pointer disabled:opacity-50"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>{changingPw ? 'Updating...' : 'Update Admin Password'}</span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {activeTab === 'staff' && (
            <div className="space-y-4">
              {loadingStaff ? (
                <p className="text-xs text-stone-500">Loading staff email accounts...</p>
              ) : (
                <StaffAccountsManager
                  user={user}
                  isAdmin={isAdmin}
                  accounts={staffAccounts}
                  onRefresh={refreshStaffAccounts}
                  compact
                />
              )}
            </div>
          )}

          {activeTab === 'inquiries' && (
            <div className="space-y-6">
              {/* Backup & Restore Controls */}
              <div className="bg-white border border-stone-200 rounded-lg p-5">
                <h3 className="font-display text-xl font-semibold text-[#080D1B] mb-1">
                  Content Backup &amp; Portability
                </h3>
                <p className="text-xs text-stone-600 mb-4">
                  Download a portable JSON copy of all website content, import an archived update,
                  or restore the company profile baseline.
                </p>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleExportJson}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#080D1B] bg-[#FAF9F6] border border-stone-300 hover:border-[#080D1B] rounded-md cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Export Backup JSON</span>
                  </button>

                  <label className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#080D1B] bg-[#FAF9F6] border border-stone-300 hover:border-[#080D1B] rounded-md cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Import JSON</span>
                    <input
                      type="file"
                      accept="application/json"
                      onChange={handleImportJson}
                      className="hidden"
                    />
                  </label>

                  <button
                    type="button"
                    onClick={handleResetDefaults}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-stone-700 bg-stone-100 hover:bg-stone-200 rounded-md cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Restore Defaults</span>
                  </button>
                </div>
              </div>

              {/* Customer Enquiries Inbox */}
              <div className="bg-white border border-stone-200 rounded-lg p-5">
                <div className="flex items-center gap-2 mb-4">
                  <Inbox className="w-4 h-4 text-[#B58938]" />
                  <h3 className="font-display text-xl font-semibold text-[#080D1B]">
                    Submitted Customer Enquiries
                  </h3>
                </div>

                {loadingInquiries ? (
                  <p className="text-xs text-stone-500">Loading enquiries...</p>
                ) : inquiries.length === 0 ? (
                  <p className="text-xs text-stone-500">No enquiries recorded yet.</p>
                ) : (
                  <div className="space-y-3">
                    {inquiries.map((inq) => (
                      <div
                        key={inq.id}
                        className="p-4 bg-[#FAF9F6] border border-stone-200 rounded-md space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-semibold text-[#080D1B]">
                              {inq.name}
                              {inq.organization ? ` · ${inq.organization}` : ''}
                            </p>
                            <p className="text-xs text-stone-600">
                              {inq.division} · {inq.contact}
                              {inq.createdAtText ? ` · ${inq.createdAtText}` : ''}
                            </p>
                          </div>
                          <span className="text-[11px] font-mono text-stone-600 uppercase">
                            {inq.status}
                          </span>
                        </div>
                        <p className="text-xs text-stone-700 leading-relaxed">{inq.message}</p>
                        <div className="flex items-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={async () => {
                              await updateInquiryStatus(inq.id, 'reviewed');
                              setInquiries((prev) =>
                                prev.map((x) =>
                                  x.id === inq.id ? { ...x, status: 'reviewed' } : x
                                )
                              );
                            }}
                            className="px-2.5 py-1 text-[11px] font-medium bg-white border border-stone-300 rounded hover:border-[#080D1B] cursor-pointer"
                          >
                            Mark Reviewed
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await deleteInquiry(inq.id);
                              setInquiries((prev) => prev.filter((x) => x.id !== inq.id));
                            }}
                            className="px-2.5 py-1 text-[11px] font-medium text-red-700 bg-white border border-red-200 rounded hover:bg-red-50 cursor-pointer"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'builder' && (
            <div className="space-y-5">
              <div className="bg-white border border-stone-200 rounded-lg p-5 space-y-4">
                <div className="flex items-start gap-3">
                  <Code2 className="w-5 h-5 text-[#B58938] shrink-0 mt-0.5" />
                  <div>
                    <h3 className="font-display text-xl font-semibold text-[#080D1B]">
                      Site Builder HTML &amp; Script Generator
                    </h3>
                    <p className="text-xs text-stone-600 leading-relaxed mt-1">
                      Generates a self-contained, scoped HTML + CSS + JavaScript bundle reflecting
                      all your current edits with zero external framework conflicts—ready to paste
                      into WordPress Custom HTML, Wix Embed, Squarespace Code Block, Webflow Embed,
                      or upload as a standalone <code className="font-mono">index.html</code>.
                    </p>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Hosted Asset Base URL (used for logos &amp; Ghanaian photos)
                  </label>
                  <input
                    type="url"
                    value={assetBaseUrl}
                    onChange={(e) => setAssetBaseUrl(e.target.value)}
                    placeholder="https://www.neworthprimeltd.com"
                    className="w-full px-3 py-2 text-xs font-mono bg-[#FAF9F6] border border-stone-300 rounded-md"
                  />
                  <p className="text-[11px] text-stone-500 mt-1">
                    Defaults to your current published app origin so images resolve reliably when
                    embedded in an external site builder.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setExportMode('embed')}
                    className={`px-3.5 py-2 text-xs font-semibold rounded-md cursor-pointer ${
                      exportMode === 'embed'
                        ? 'bg-[#080D1B] text-white'
                        : 'bg-[#F2EFE9] text-stone-700'
                    }`}
                  >
                    Site Builder Embed Snippet
                  </button>
                  <button
                    type="button"
                    onClick={() => setExportMode('standalone')}
                    className={`px-3.5 py-2 text-xs font-semibold rounded-md cursor-pointer ${
                      exportMode === 'standalone'
                        ? 'bg-[#080D1B] text-white'
                        : 'bg-[#F2EFE9] text-stone-700'
                    }`}
                  >
                    Full Standalone HTML Page
                  </button>
                </div>

                {(() => {
                  const generated = generateSiteBuilderCode(
                    draftSettings,
                    draftDivisions,
                    assetBaseUrl,
                    exportMode,
                    farmPosts
                  );
                  return (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <span className="font-mono text-[11px] text-stone-500">
                          Size: {(generated.length / 1024).toFixed(1)} KB
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await navigator.clipboard.writeText(generated);
                                setCopiedScript(true);
                                window.setTimeout(() => setCopiedScript(false), 2500);
                              } catch {
                                showToast('error', 'Clipboard unavailable—select and copy below.');
                              }
                            }}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#1B4332] hover:bg-[#143326] rounded-md cursor-pointer"
                          >
                            {copiedScript ? (
                              <Check className="w-3.5 h-3.5" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                            <span>{copiedScript ? 'Copied!' : 'Copy Code'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const blob = new Blob([generated], { type: 'text/html' });
                              const url = URL.createObjectURL(blob);
                              const a = document.createElement('a');
                              a.href = url;
                              a.download =
                                exportMode === 'standalone'
                                  ? 'index.html'
                                  : 'neworth-prime-site-builder-embed.html';
                              a.click();
                              URL.revokeObjectURL(url);
                            }}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#080D1B] bg-[#FAF9F6] border border-stone-300 hover:border-[#080D1B] rounded-md cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Download .html</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const docContent = generateSiteBuilderDoc(
                                draftSettings,
                                draftDivisions,
                                assetBaseUrl,
                                exportMode,
                                farmPosts
                              );
                              const blob = new Blob(['\ufeff', docContent], {
                                type: 'application/msword;charset=utf-8',
                              });
                              const url = URL.createObjectURL(blob);
                              const a = document.createElement('a');
                              a.href = url;
                              a.download = 'Neworth_Prime_Website_Script_Documentation.doc';
                              a.click();
                              URL.revokeObjectURL(url);
                            }}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#080D1B] hover:bg-[#162038] rounded-md cursor-pointer"
                          >
                            <FileText className="w-3.5 h-3.5 text-[#D4AA54]" />
                            <span>Download .doc Guide</span>
                          </button>
                          <a
                            href="/Neworth_Prime_Website_Coding_Script.doc"
                            download="Neworth_Prime_Website_Coding_Script.doc"
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#080D1B] bg-[#F2EFE9] border border-stone-300 hover:border-[#080D1B] rounded-md cursor-pointer"
                          >
                            <FileText className="w-3.5 h-3.5 text-[#1B4332]" />
                            <span>Download Full Source (.doc)</span>
                          </a>
                        </div>
                      </div>

                      <textarea
                        readOnly
                        rows={12}
                        value={generated}
                        onFocus={(e) => e.currentTarget.select()}
                        aria-label="Generated site builder HTML and script"
                        className="w-full p-3 text-[11px] font-mono bg-[#080D1B] text-stone-100 border border-stone-300 rounded-md"
                      />
                    </>
                  );
                })()}
              </div>
            </div>
          )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
