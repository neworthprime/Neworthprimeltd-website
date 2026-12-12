import { Compass, Leaf, Truck } from 'lucide-react';
import { CORE_VALUES, SiteSettingsData } from '../data/companyData';
import { AdinkraSeal, KenteAccentStrip } from './CulturalMotifs';

interface GhanaFootprintSectionProps {
  siteSettings: SiteSettingsData;
}

export function GhanaFootprintSection({ siteSettings }: GhanaFootprintSectionProps) {
  return (
    <section id="footprint" className="scroll-mt-16 bg-[#080D1B] text-white">
      <KenteAccentStrip />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
        {/* Regional Synergy Header */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-12 items-start pb-14 border-b border-white/15">
          <div className="md:col-span-5 lg:col-span-6">
            <div className="flex items-center gap-3 text-[#D4AA54] mb-3">
              <AdinkraSeal className="w-6 h-6" />
              <span className="text-xs font-mono tracking-wider">
                GHANAIAN REGIONAL FOOTPRINT
              </span>
            </div>
            <h2
              className="font-display text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight leading-tight text-white"
              style={{ textWrap: 'balance' }}
            >
              {siteSettings.footprintTitle}
            </h2>
          </div>

          <div className="md:col-span-7 lg:col-span-6 space-y-6 text-stone-300 text-base leading-relaxed">
            <p>{siteSettings.footprintSummary}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4 border-t border-white/15">
              <div>
                <div className="flex items-center gap-2 text-[#D4AA54] text-sm font-semibold mb-1.5">
                  <Leaf className="w-4 h-4" />
                  <span>{siteSettings.centralRegionTitle}</span>
                </div>
                <p className="text-sm text-stone-300 leading-relaxed">
                  {siteSettings.centralRegionSummary}
                </p>
              </div>
              <div>
                <div className="flex items-center gap-2 text-[#D4AA54] text-sm font-semibold mb-1.5">
                  <Truck className="w-4 h-4" />
                  <span>{siteSettings.greaterAccraTitle}</span>
                </div>
                <p className="text-sm text-stone-300 leading-relaxed">
                  {siteSettings.greaterAccraSummary}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Vision, Mission & Strategic Direction */}
        <div className="py-14 grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-10 border-b border-white/15">
          <div className="md:col-span-5 space-y-8">
            <div>
              <p className="text-xs font-mono tracking-wider text-[#D4AA54] mb-2">
                CORPORATE VISION
              </p>
              <p className="font-display text-2xl sm:text-3xl font-medium text-white leading-snug">
                “{siteSettings.vision}”
              </p>
            </div>
            <div className="pt-6 border-t border-white/15">
              <p className="text-xs font-mono tracking-wider text-[#D4AA54] mb-2">
                CORPORATE MISSION
              </p>
              <p className="text-sm sm:text-base text-stone-300 leading-relaxed">
                {siteSettings.mission}
              </p>
            </div>
          </div>

          <div className="md:col-span-7 md:pl-8 md:border-l md:border-white/15">
            <div className="flex items-center gap-2 text-xs font-mono tracking-wider text-[#D4AA54] mb-5">
              <Compass className="w-4 h-4" />
              <span>STRATEGIC PRIORITIES</span>
            </div>
            <ol className="divide-y divide-white/10">
              {siteSettings.strategicPriorities.map((priority, idx) => (
                <li key={`${idx}-${priority}`} className="py-4 first:pt-0 last:pb-0 flex items-baseline gap-4">
                  <span className="font-mono text-xs text-[#D4AA54] tabular-nums shrink-0">
                    0{idx + 1}.
                  </span>
                  <span className="text-sm sm:text-base text-stone-200 leading-relaxed">
                    {priority}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </div>

        {/* Six Core Values */}
        <div className="pt-14">
          <p className="text-xs font-mono tracking-wider text-[#D4AA54] mb-3">
            CORE VALUES
          </p>
          <h3 className="font-display text-2xl sm:text-3xl font-semibold text-white mb-8">
            Principles guiding every partnership
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-8">
            {CORE_VALUES.map((val, idx) => (
              <div key={val.title} className="pt-5 border-t border-white/15">
                <p className="text-xs font-mono text-[#D4AA54] tabular-nums mb-1">
                  0{idx + 1}
                </p>
                <h4 className="font-display text-xl font-semibold text-white mb-2">
                  {val.title}
                </h4>
                <p className="text-sm text-stone-300 leading-relaxed">
                  {val.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <KenteAccentStrip />
    </section>
  );
}
