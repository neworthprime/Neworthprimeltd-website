import { ArrowUpRight, Check, MapPin } from 'lucide-react';
import { DivisionItem } from '../data/companyData';
import { SmartImage } from './SmartImage';

interface DivisionsSectionProps {
  divisions: DivisionItem[];
  onSelectDivisionForQuote: (divisionName: string) => void;
  activeFilter: string;
  onFilterChange: (filterId: string) => void;
}

export function DivisionsSection({
  divisions,
  onSelectDivisionForQuote,
  activeFilter,
  onFilterChange,
}: DivisionsSectionProps) {
  const visibleDivisions: DivisionItem[] =
    activeFilter === 'all'
      ? divisions
      : divisions.filter((division) => division.id === activeFilter);

  const renderedDivisions = visibleDivisions.length > 0 ? visibleDivisions : divisions;

  return (
    <section id="divisions" className="scroll-mt-16 py-16 lg:py-24 bg-[#FAF9F6]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Heading + Segmented Filter */}
        <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-6 pb-10 border-b border-stone-200">
          <div className="max-w-2xl xl:max-w-lg">
            <p className="text-xs font-mono tracking-wider text-[#B58938] mb-2">
              OPERATING DIVISIONS
            </p>
            <h2
              className="font-display text-3xl sm:text-4xl lg:text-5xl font-semibold text-[#080D1B] tracking-tight leading-tight"
              style={{ textWrap: 'balance' }}
            >
              Complementary Ghanaian ventures built for lasting value.
            </h2>
          </div>

          {/* Interactive Filter Tabs */}
          <div
            role="tablist"
            aria-label="Filter business divisions"
            className="flex flex-wrap items-center gap-1.5 p-1.5 bg-[#F2EFE9] border border-stone-200 rounded-lg self-start xl:self-auto xl:shrink-0"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeFilter === 'all'}
              onClick={() => onFilterChange('all')}
              className={`px-3 py-2 text-xs font-semibold rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                activeFilter === 'all'
                  ? 'bg-[#080D1B] text-white'
                  : 'text-stone-700 hover:text-[#080D1B]'
              }`}
            >
              All Divisions
            </button>
            {divisions.map((division) => (
              <button
                key={division.id}
                type="button"
                role="tab"
                aria-selected={activeFilter === division.id}
                onClick={() => onFilterChange(division.id)}
                className={`px-3 py-2 text-xs font-semibold rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                  activeFilter === division.id
                    ? 'bg-[#080D1B] text-white'
                    : 'text-stone-700 hover:text-[#080D1B]'
                }`}
              >
                {division.shortName}
              </button>
            ))}
          </div>
        </div>

        {/* Division Cards Grid */}
        <div
          className={`mt-10 grid gap-6 lg:gap-8 items-stretch ${
            renderedDivisions.length === 1
              ? 'grid-cols-1'
              : 'grid-cols-1 md:grid-cols-2'
          }`}
        >
          {renderedDivisions.map((division) => {
            const isSingleFocus = renderedDivisions.length === 1;
            return (
              <article
                key={division.id}
                className={`group bg-white border border-stone-200/90 shadow-xs rounded-xl overflow-hidden flex flex-col ${
                  isSingleFocus ? 'md:grid md:grid-cols-12' : ''
                }`}
              >
                {/* Photographic Header */}
                <div
                  className={`relative overflow-hidden bg-stone-100 shrink-0 ${
                    isSingleFocus
                      ? 'md:col-span-5 aspect-[4/3] md:aspect-auto md:min-h-[380px] lg:min-h-[420px] md:h-full'
                      : 'aspect-[4/3]'
                  }`}
                >
                  <SmartImage
                    src={division.photo}
                    alt={division.photoAlt}
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                    fallbackTitle={division.name}
                    fallbackSubtitle={`${division.location} · ${division.region}`}
                  />
                </div>

                {/* Editorial Body + Attached Division Logo */}
                <div
                  className={`p-6 md:p-6 lg:p-8 flex-1 flex flex-col justify-between ${
                    isSingleFocus ? 'md:col-span-7' : ''
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-4 mb-5">
                      <div>
                        <p className="text-xs font-medium text-stone-500">
                          <span className="font-mono text-[#080D1B]">{division.index}.</span>{' '}
                          {division.sector}
                        </p>
                        <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[#080D1B] mt-1">
                          {division.name}
                        </h3>
                        <p className="inline-flex items-center gap-1.5 text-xs text-stone-600 mt-1.5">
                          <MapPin className="w-3.5 h-3.5 text-[#B58938] shrink-0" />
                          <span>
                            {division.location} · {division.region}
                          </span>
                        </p>
                      </div>

                      <div className="w-24 h-24 md:w-20 md:h-20 lg:w-24 lg:h-24 xl:w-28 xl:h-28 shrink-0 bg-white border border-stone-200 rounded-md p-2 flex items-center justify-center">
                        <SmartImage
                          src={division.logo}
                          alt={`${division.name} official division logo`}
                          className="w-full h-full object-contain"
                          fallbackTitle={division.shortName}
                        />
                      </div>
                    </div>

                    <p className="text-sm sm:text-base text-stone-700 leading-relaxed mb-6">
                      {division.summary}
                    </p>

                    <div className="py-3.5 px-4 bg-[#FAF9F6] border border-stone-200 rounded-md mb-6 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-medium text-stone-500">
                        {division.keyMetricLabel}
                      </span>
                      <span className="font-mono text-xs sm:text-sm font-medium text-[#080D1B] tabular-nums">
                        {division.keyMetricValue}
                      </span>
                    </div>

                    <ul className="space-y-2.5 mb-7">
                      {division.capabilities.map((cap) => (
                        <li
                          key={cap}
                          className="flex items-start gap-2.5 text-sm text-stone-700 leading-snug"
                        >
                          <Check className="w-4 h-4 text-[#1B4332] shrink-0 mt-0.5" />
                          <span>{cap}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="pt-5 border-t border-stone-200 flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs italic text-stone-500">
                      “{division.tagline}”
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      {division.id === 'cake-farms' && (
                        <a
                          href="#farm-updates"
                          className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-[#1B4332] bg-[#FAF9F6] border border-[#1B4332]/30 hover:bg-[#1B4332] hover:text-white rounded-md transition-colors duration-150 whitespace-nowrap"
                        >
                          <span>Farm Field Photos</span>
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => onSelectDivisionForQuote(division.name)}
                        className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#080D1B] hover:bg-[#162038] rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B58938]"
                      >
                        <span>Enquire with {division.shortName}</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
