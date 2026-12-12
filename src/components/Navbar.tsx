import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { SiteSettingsData } from '../data/companyData';

interface NavbarProps {
  siteSettings: SiteSettingsData;
  onRequestQuote: () => void;
}

export function Navbar({ siteSettings, onRequestQuote }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks = [
    { label: 'Divisions', href: '#divisions' },
    { label: 'Farm Updates', href: '#farm-updates' },
    { label: 'Footprint', href: '#footprint' },
    { label: 'Leadership', href: '#leadership' },
    { label: 'Contact', href: '#contact' },
  ];

  const handleMobileNav = (href: string) => {
    setMobileMenuOpen(false);
    const el = document.querySelector(href);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FAF9F6]/95 backdrop-blur-md border-b border-stone-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 lg:gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="#top"
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B58938]"
        >
          <span className="w-8 h-8 rounded bg-[#080D1B] p-0.5 flex items-center justify-center shrink-0 border border-stone-300">
            <img
              src={siteSettings.mainLogo}
              alt={`${siteSettings.shortName} emblem`}
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain"
            />
          </span>
          <span className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[#080D1B]">
            {siteSettings.shortName}
          </span>
        </a>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center md:gap-5 lg:gap-8 md:text-[13px] lg:text-sm font-medium text-stone-700"
        >
          {navLinks.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:border-[#B58938] hover:text-[#080D1B] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B58938]"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onRequestQuote}
            className="hidden sm:inline-flex items-center justify-center px-5 py-2.5 text-xs font-semibold tracking-wide text-white bg-[#080D1B] hover:bg-[#162038] rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B58938]"
          >
            Request Quote
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-md text-[#080D1B] hover:bg-stone-200/60 transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-stone-200 bg-[#FAF9F6] px-4 py-4 space-y-2">
          {navLinks.map((item) => (
            <button
              key={item.href}
              type="button"
              onClick={() => handleMobileNav(item.href)}
              className="block w-full text-left px-3 py-2.5 text-sm font-medium text-stone-800 hover:bg-stone-200/50 rounded-md cursor-pointer"
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onRequestQuote();
            }}
            className="w-full mt-2 px-4 py-3 text-sm font-semibold text-white bg-[#080D1B] hover:bg-[#162038] rounded-md cursor-pointer"
          >
            Request Quote
          </button>
        </div>
      )}
    </header>
  );
}
