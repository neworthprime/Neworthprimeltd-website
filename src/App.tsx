import { useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { Edit3, Mail } from 'lucide-react';
import {
  DEFAULT_DIVISIONS,
  DEFAULT_FARM_ACTIVITIES,
  DEFAULT_SITE_SETTINGS,
  DivisionItem,
  FarmActivityPost,
  SiteSettingsData,
  StaffDirectoryEntry,
} from './data/companyData';
import { auth, googleProvider } from './lib/firebase';
import {
  checkIsAdminUser,
  loadFarmActivities,
  loadPublicSiteContent,
  resolveStaffSession,
} from './services/siteContentService';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { DivisionsSection } from './components/DivisionsSection';
import { FarmActivitiesSection } from './components/FarmActivitiesSection';
import { GhanaFootprintSection } from './components/GhanaFootprintSection';
import { LeadershipSection } from './components/LeadershipSection';
import { ContactFooterSection } from './components/ContactFooterSection';
import { SiteEditorDrawer } from './components/SiteEditorDrawer';
import { StaffMailPortal } from './components/StaffMailPortal';

export default function App() {
  const [siteSettings, setSiteSettings] = useState<SiteSettingsData>(DEFAULT_SITE_SETTINGS);
  const [divisions, setDivisions] = useState<DivisionItem[]>(DEFAULT_DIVISIONS);
  const [farmPosts, setFarmPosts] = useState<FarmActivityPost[]>(DEFAULT_FARM_ACTIVITIES);
  const [selectedDivision, setSelectedDivision] = useState<string>('General Corporate Enquiry');
  const [activeDivisionFilter, setActiveDivisionFilter] = useState<string>('all');
  const [editorOpen, setEditorOpen] = useState(false);
  const [staffMailOpen, setStaffMailOpen] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [staffMailbox, setStaffMailbox] = useState<StaffDirectoryEntry | null>(null);

  useEffect(() => {
    void loadPublicSiteContent().then(({ settings, divisions: loadedDivisions }) => {
      setSiteSettings(settings);
      setDivisions(loadedDivisions);
    });
    void loadFarmActivities().then(({ posts }) => {
      setFarmPosts(posts);
    });
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        let adminStatus = false;
        try {
          adminStatus = await checkIsAdminUser(currentUser);
          setIsAdmin(adminStatus);
        } catch {
          setIsAdmin(false);
        }
        try {
          const { mailbox } = await resolveStaffSession(currentUser, adminStatus);
          setStaffMailbox(mailbox);
        } catch {
          setStaffMailbox(null);
        }
      } else {
        setIsAdmin(false);
        setStaffMailbox(null);
      }
    });
    return unsubscribe;
  }, []);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleSelectDivisionForQuote = (divisionName: string) => {
    setSelectedDivision(divisionName);
    scrollToSection('contact');
  };

  const handleHeroDivisionSelect = (divisionId: string) => {
    setActiveDivisionFilter(divisionId);
    scrollToSection('divisions');
  };

  const handleSignIn = async () => {
    await signInWithPopup(auth, googleProvider);
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  const canManageFarmPhotos = isAdmin;

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-[#141824]">
      <Navbar
        siteSettings={siteSettings}
        onRequestQuote={() => scrollToSection('contact')}
      />
      <main className="flex-1">
        <HeroSection
          siteSettings={siteSettings}
          divisions={divisions}
          onExploreDivisions={() => {
            setActiveDivisionFilter('all');
            scrollToSection('divisions');
          }}
          onSelectDivision={handleHeroDivisionSelect}
        />
        <DivisionsSection
          divisions={divisions}
          activeFilter={activeDivisionFilter}
          onFilterChange={setActiveDivisionFilter}
          onSelectDivisionForQuote={handleSelectDivisionForQuote}
        />
        <FarmActivitiesSection
          posts={farmPosts}
          user={user}
          canManageFarmPhotos={canManageFarmPhotos}
          onSignIn={handleSignIn}
          onPostsChange={setFarmPosts}
        />
        <GhanaFootprintSection siteSettings={siteSettings} />
        <LeadershipSection siteSettings={siteSettings} />
        <ContactFooterSection
          siteSettings={siteSettings}
          divisions={divisions}
          selectedDivision={selectedDivision}
          onOpenEditor={() => setEditorOpen(true)}
          onOpenStaffMail={() => setStaffMailOpen(true)}
        />
      </main>

      {/* Subtle Floating Admin / Official Controls when signed in */}
      {(isAdmin || staffMailbox) && !editorOpen && !staffMailOpen && (
        <div className="fixed bottom-4 right-4 z-30 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setStaffMailOpen(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 text-xs font-semibold text-white bg-[#1B4332] border border-[#D4AA54]/40 shadow-lg hover:bg-[#143326] rounded-md cursor-pointer"
          >
            <Mail className="w-3.5 h-3.5 text-[#D4AA54]" />
            <span>Staff Mail</span>
          </button>
          {isAdmin && (
            <button
              type="button"
              onClick={() => setEditorOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#080D1B] border border-[#D4AA54]/50 shadow-lg hover:bg-[#162038] rounded-md cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5 text-[#D4AA54]" />
              <span>Edit Site</span>
            </button>
          )}
        </div>
      )}

      <SiteEditorDrawer
        isOpen={editorOpen}
        onClose={() => setEditorOpen(false)}
        user={user}
        isAdmin={isAdmin}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
        siteSettings={siteSettings}
        divisions={divisions}
        farmPosts={farmPosts}
        onApplyLocalUpdate={(nextSettings, nextDivisions) => {
          setSiteSettings(nextSettings);
          setDivisions(nextDivisions);
        }}
      />

      <StaffMailPortal
        isOpen={staffMailOpen}
        onClose={() => setStaffMailOpen(false)}
        user={user}
        isAdmin={isAdmin}
        siteSettings={siteSettings}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
        onMailboxResolved={setStaffMailbox}
      />
    </div>
  );
}
