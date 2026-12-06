import { useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { Edit3 } from 'lucide-react';
import {
  DEFAULT_DIVISIONS,
  DEFAULT_SITE_SETTINGS,
  DivisionItem,
  SiteSettingsData,
} from './data/companyData';
import { auth, googleProvider } from './lib/firebase';
import {
  checkIsAdminUser,
  loadPublicSiteContent,
} from './services/siteContentService';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { DivisionsSection } from './components/DivisionsSection';
import { GhanaFootprintSection } from './components/GhanaFootprintSection';
import { LeadershipSection } from './components/LeadershipSection';
import { ContactFooterSection } from './components/ContactFooterSection';
import { SiteEditorDrawer } from './components/SiteEditorDrawer';

export default function App() {
  const [siteSettings, setSiteSettings] = useState<SiteSettingsData>(DEFAULT_SITE_SETTINGS);
  const [divisions, setDivisions] = useState<DivisionItem[]>(DEFAULT_DIVISIONS);
  const [selectedDivision, setSelectedDivision] = useState<string>('General Corporate Enquiry');
  const [activeDivisionFilter, setActiveDivisionFilter] = useState<string>('all');
  const [editorOpen, setEditorOpen] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    void loadPublicSiteContent().then(({ settings, divisions: loadedDivisions }) => {
      setSiteSettings(settings);
      setDivisions(loadedDivisions);
    });
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        try {
          const adminStatus = await checkIsAdminUser(currentUser);
          setIsAdmin(adminStatus);
        } catch {
          setIsAdmin(false);
        }
      } else {
        setIsAdmin(false);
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
        <GhanaFootprintSection siteSettings={siteSettings} />
        <LeadershipSection siteSettings={siteSettings} />
        <ContactFooterSection
          siteSettings={siteSettings}
          divisions={divisions}
          selectedDivision={selectedDivision}
          onOpenEditor={() => setEditorOpen(true)}
        />
      </main>

      {/* Subtle Floating Admin Control when signed in as verified administrator */}
      {isAdmin && !editorOpen && (
        <button
          type="button"
          onClick={() => setEditorOpen(true)}
          className="fixed bottom-4 right-4 z-30 inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#080D1B] border border-[#D4AA54]/50 shadow-lg hover:bg-[#162038] rounded-md cursor-pointer"
        >
          <Edit3 className="w-3.5 h-3.5 text-[#D4AA54]" />
          <span>Edit Site</span>
        </button>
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
        onApplyLocalUpdate={(nextSettings, nextDivisions) => {
          setSiteSettings(nextSettings);
          setDivisions(nextDivisions);
        }}
      />
    </div>
  );
}
