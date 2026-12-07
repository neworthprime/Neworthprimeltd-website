import { ArrowRight, ArrowUpRight, MapPin, MessageCircle } from 'lucide-react';
import { DivisionItem, SiteSettingsData } from '../data/companyData';
import { SmartImage } from './SmartImage';
import { KenteAccentStrip } from './CulturalMotifs';

interface HeroSectionProps {
  siteSettings: SiteSettingsData;
  divisions: DivisionItem[];
  onExploreDivisions: () => void;
  onSelectDivision: (divisionId: string) => void;
}

export function HeroSection({
  siteSettings,
  divisions,
  onExploreDivisions,
  onSelectDivision,
}: HeroSectionProps) {
  const topFourDivisions = divisions.slice(0, 4);
  const divisionCountLabel =
    divisions.length < 10 ? `0${divisions.length} Divisions` : `${divisions.length} Divisions`;

  const proofStrip = [
    {
      value: divisionCountLabel,
      label: 'Agro-Business, Logistics, Retail & Hospitality',
    },
    {
      value: siteSettings.estateAcreageLabel,
      label: siteSettings.estateAcreageDesc,
    },
    {
      value: '02 Regions',
      label: 'Central Region Cultivation & Greater Accra Trade',
    },
    {
      value: siteSettings.registrationNo,
      label: `Registered Ghanaian Enterprise · Est. ${siteSettings.incorporatedDate}`,
    },
  ];

  return (
    <section id="top" className="relative bg-[#FAF9F6]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 lg:pt-8 pb-10 lg:pb-14">
        {/* Graphical Hero Canvas: Full-Bleed Accra Welcome + 4-Division Visual Mosaic */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 items-stretch">
          {/* Primary Ghanaian Editorial Hero Panel */}
          <div className="lg:col-span-7 relative min-h-[420px] sm:min-h-[480px] lg:min-h-[560px] rounded-xl overflow-hidden border border-stone-300/80 shadow-sm bg-[#080D1B] flex flex-col justify-between">
            <SmartImage
              src={siteSettings.heroPhoto}
              alt="Independence Arch at Black Star Square and Accra commercial skyline along Ghana's Atlantic coast in natural daylight"
              className="absolute inset-0 w-full h-full object-cover"
              fallbackTitle={siteSettings.companyName}
              fallbackSubtitle="Accra & Central Region, Ghana"
            />
            <div
              className="absolute inset-0 bg-gradient-to-t from-[#080D1B]/95 via-[#080D1B]/58 to-[#080D1B]/25 pointer-events-none"
              aria-hidden="true"
            />

            {/* Top Row inside Hero: Crest + Regional Anchor */}
            <div className="relative z-10 p-5 sm:p-8 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-lg overflow-hidden bg-[#080D1B]/90 border border-[#D4AA54]/60 p-1.5 flex items-center justify-center shrink-0">
                  <SmartImage
                    src={siteSettings.mainLogo}
                    alt={`${siteSettings.companyName} official corporate emblem`}
                    className="w-full h-full object-contain"
                    fallbackTitle="NP"
                  />
                </div>
                <div className="text-white">
                  <p className="font-display text-lg sm:text-xl font-semibold tracking-tight leading-tight">
                    {siteSettings.shortName}
                  </p>
                  <p className="text-xs text-[#D4AA54] font-medium tracking-wide mt-0.5">
                    Accra &amp; Central Region · Republic of Ghana
                  </p>
                </div>
              </div>
            </div>

            {/* Bottom Row inside Hero: Warm Akwaaba Greeting, Headline & Primary CTAs */}
            <div className="relative z-10 p-5 sm:p-8 pt-10">
              <p className="text-xs sm:text-sm font-medium tracking-wide text-[#D4AA54] mb-2">
                {siteSettings.welcomeGreeting}
              </p>

              <h1
                className="font-display font-semibold text-white tracking-tight leading-[1.06] mb-3.5 max-w-2xl"
                style={{
                  fontSize: 'clamp(2rem, 3.6vw, 3.35rem)',
                  textWrap: 'balance',
                }}
              >
                {siteSettings.heroHeadline}
              </h1>

              <p className="text-sm sm:text-base text-stone-100 leading-relaxed max-w-xl mb-6">
                {siteSettings.heroSubheadline}
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onExploreDivisions}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#080D1B] bg-[#D4AA54] hover:bg-[#e1ba68] rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <span>Explore Our Divisions</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <a
                  href={`https://wa.me/${siteSettings.primaryPhoneRaw}?text=${encodeURIComponent(
                    `Akwaaba ${siteSettings.companyName}, I would like to make a business enquiry.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-3 text-sm font-semibold text-white bg-[#080D1B]/65 hover:bg-[#080D1B]/85 backdrop-blur-sm border border-white/30 rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AA54]"
                >
                  <MessageCircle className="w-4 h-4 text-[#D4AA54]" />
                  <span>WhatsApp {siteSettings.primaryPhoneDisplay}</span>
                </a>
              </div>
            </div>
          </div>

          {/* Right Column (Desktop) / Immediate Below-Banner Visual Grid (Mobile): 2x2 Graphical Divisions Mosaic */}
          <div className="lg:col-span-5 grid grid-cols-2 gap-3 sm:gap-4">
            {topFourDivisions.map((division) => (
              <button
                key={division.id}
                type="button"
                onClick={() => onSelectDivision(division.id)}
                className="group relative flex flex-col justify-between min-h-[168px] sm:min-h-[225px] lg:min-h-0 rounded-xl overflow-hidden border border-stone-300/80 shadow-sm bg-[#080D1B] text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B58938]"
              >
                <SmartImage
                  src={division.photo}
                  alt={division.photoAlt}
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-104"
                  fallbackTitle={division.shortName}
                  fallbackSubtitle={division.location}
                />
                <div
                  className="absolute inset-0 bg-gradient-to-t from-[#080D1B]/95 via-[#080D1B]/42 to-[#080D1B]/12 transition-opacity duration-200"
                  aria-hidden="true"
                />

                {/* Top Corner Official Logo Medallion */}
                <div className="relative z-10 p-3 sm:p-4 flex items-start justify-between gap-2">
                  <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-lg bg-white/95 p-1 border border-stone-200 shadow-xs flex items-center justify-center shrink-0">
                    <SmartImage
                      src={division.logo}
                      alt={`${division.name} logo`}
                      className="w-full h-full object-contain"
                      fallbackTitle={division.shortName}
                    />
                  </div>
                  <span className="w-8 h-8 rounded-md bg-[#080D1B]/50 text-white border border-white/20 flex items-center justify-center opacity-90 group-hover:opacity-100 group-hover:bg-[#D4AA54] group-hover:text-[#080D1B] group-hover:border-[#D4AA54] transition-colors duration-150">
                    <ArrowUpRight className="w-4 h-4" />
                  </span>
                </div>

                {/* Bottom Visual Caption */}
                <div className="relative z-10 mt-auto p-3 sm:p-4 pt-6">
                  <p className="font-mono text-[11px] text-[#D4AA54] tracking-wide truncate">
                    {division.index} · {division.sector.split('&')[0].trim()}
                  </p>
                  <p className="font-display text-lg sm:text-xl font-semibold text-white leading-tight mt-0.5">
                    {division.shortName}
                  </p>
                  <p className="inline-flex items-center gap-1 text-[11px] text-stone-200 mt-1">
                    <MapPin className="w-3 h-3 text-[#D4AA54] shrink-0" />
                    <span className="truncate">{division.location}</span>
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Full-Width 4-Column Structural Proof Strip */}
        <div className="mt-6 lg:mt-8 grid grid-cols-2 lg:grid-cols-4 gap-px bg-stone-200 border border-stone-200 rounded-xl overflow-hidden">
          {proofStrip.map((item) => (
            <div key={item.label} className="p-4 sm:p-5 bg-white">
              <p className="font-mono text-base sm:text-lg font-medium text-[#080D1B] tabular-nums">
                {item.value}
              </p>
              <p className="text-xs text-stone-600 mt-1 leading-snug">
                {item.label}
              </p>
            </div>
          ))}
        </div>
      </div>

      <KenteAccentStrip />
    </section>
  );
}
