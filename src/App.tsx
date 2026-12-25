import { useEffect, useState } from 'react';
import {
  DEFAULT_DIVISIONS,
  DEFAULT_FARM_ACTIVITIES,
  DEFAULT_SITE_SETTINGS,
  DivisionItem,
  FarmActivityPost,
  SiteSettingsData,
} from './data/companyData';
import { loadFarmActivities, loadPublicSiteContent } from './services/siteContentService';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { DivisionsSection } from './components/DivisionsSection';
import { FarmActivitiesSection } from './components/FarmActivitiesSection';
import { GhanaFootprintSection } from './components/GhanaFootprintSection';
import { LeadershipSection } from './components/LeadershipSection';
import { ContactFooterSection } from './components/ContactFooterSection';

export default function App() {
  const [siteSettings, setSiteSettings] = useState<SiteSettingsData>(DEFAULT_SITE_SETTINGS);
  const [divisions, setDivisions] = useState<DivisionItem[]>(DEFAULT_DIVISIONS);
  const [farmPosts, setFarmPosts] = useState<FarmActivityPost[]>(DEFAULT_FARM_ACTIVITIES);
  const [selectedDivision, setSelectedDivision] = useState<string>('General Corporate Enquiry');
  const [activeDivisionFilter, setActiveDivisionFilter] = useState<string>('all');

  useEffect(() => {
    void loadPublicSiteContent().then(({ settings, divisions: loadedDivisions }) => {
      setSiteSettings(settings);
      setDivisions(loadedDivisions);
    });
    void loadFarmActivities().then(({ posts }) => {
      if (posts.length > 0) {
        setFarmPosts(posts);
      }
    });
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

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-[#141824] overflow-x-clip">
      <Navbar
        siteSettings={siteSettings}
        onRequestQuote={() => scrollToSection('contact')}
      />
      <main className="flex-1 safe-overflow-x">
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
        <FarmActivitiesSection posts={farmPosts} />
        <GhanaFootprintSection siteSettings={siteSettings} />
        <LeadershipSection siteSettings={siteSettings} />
        <ContactFooterSection
          siteSettings={siteSettings}
          divisions={divisions}
          selectedDivision={selectedDivision}
          onSelectDivision={handleHeroDivisionSelect}
        />
      </main>
    </div>
  );
}
