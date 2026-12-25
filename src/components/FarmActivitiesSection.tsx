import { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Droplets,
  MapPin,
  PackageCheck,
  ShieldCheck,
  Sprout,
  X,
} from 'lucide-react';
import { FarmActivityPost } from '../data/companyData';
import { SmartImage } from './SmartImage';

interface FarmActivitiesSectionProps {
  posts: FarmActivityPost[];
}

const CATEGORIES: Array<'All' | FarmActivityPost['category']> = [
  'All',
  'Pineapple Cultivation',
  'Livestock & Animal Care',
  'Harvest & Processing',
  'General Farm Update',
];

const MODERN_PRACTICE_PILLARS = [
  {
    index: '01',
    title: 'Solar Drip Fertigation',
    detail: 'Polyethylene mulched beds fed by solar-pumped micro-drip laterals.',
    icon: Droplets,
  },
  {
    index: '02',
    title: 'Bio-Secure Livestock Housing',
    detail: 'Ventilated slatted pens with automated drinkers and herd health logs.',
    icon: ShieldCheck,
  },
  {
    index: '03',
    title: 'Agro-Processing & Grading',
    detail: 'Value-added agro-processing, stainless sorting, digital scaling, and export crates.',
    icon: PackageCheck,
  },
  {
    index: '04',
    title: 'Out-Growing & Export Supply',
    detail: 'Partner out-grower harvests, agro-marketing, and Eulogia export dispatch.',
    icon: ClipboardCheck,
  },
];

export function FarmActivitiesSection({ posts }: FarmActivitiesSectionProps) {
  const [activeCategory, setActiveCategory] = useState<'All' | FarmActivityPost['category']>('All');
  const [selectedPost, setSelectedPost] = useState<FarmActivityPost | null>(null);

  const filteredPosts =
    activeCategory === 'All'
      ? posts
      : posts.filter((post) => post.category === activeCategory);

  const featuredPost = filteredPosts[0] || null;
  const secondaryPosts = filteredPosts.slice(1);

  const selectedIndex = selectedPost
    ? filteredPosts.findIndex((p) => p.id === selectedPost.id)
    : -1;

  const stepSelectedPost = (delta: number) => {
    if (filteredPosts.length === 0 || selectedIndex < 0) return;
    const nextIdx = (selectedIndex + delta + filteredPosts.length) % filteredPosts.length;
    setSelectedPost(filteredPosts[nextIdx]);
  };

  useEffect(() => {
    if (!selectedPost) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSelectedPost(null);
      } else if (event.key === 'ArrowLeft' && filteredPosts.length > 1) {
        const idx = filteredPosts.findIndex((p) => p.id === selectedPost.id);
        if (idx >= 0) {
          setSelectedPost(filteredPosts[(idx - 1 + filteredPosts.length) % filteredPosts.length]);
        }
      } else if (event.key === 'ArrowRight' && filteredPosts.length > 1) {
        const idx = filteredPosts.findIndex((p) => p.id === selectedPost.id);
        if (idx >= 0) {
          setSelectedPost(filteredPosts[(idx + 1) % filteredPosts.length]);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedPost, filteredPosts]);

  return (
    <section
      id="farm-updates"
      className="scroll-mt-16 py-16 lg:py-24 bg-white border-t border-stone-200"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header Bar */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-stone-200">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-mono tracking-wider text-[#1B4332] mb-2">
              <Sprout className="w-4 h-4 text-[#B58938]" />
              <span>CAKE FARMS · MODERN AGRITECH &amp; FIELD JOURNAL</span>
            </div>
            <h2
              className="font-display text-3xl sm:text-4xl lg:text-5xl font-semibold text-[#080D1B] tracking-tight leading-tight"
              style={{ textWrap: 'balance' }}
            >
              Modernized crop production, out-growing, livestock &amp; agro-processing operations.
            </h2>
            <p className="text-sm sm:text-base text-stone-600 mt-3 leading-relaxed">
              Live field documentation across our multi-site pineapple and diversified crop
              production, partner out-grower blocks, ventilated bio-secure livestock housing,
              agro-processing, agro-marketing, and scheduled nationwide &amp; export harvests.
            </p>
          </div>
        </div>

        {/* Modern Agritech Systems Strip */}
        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-stone-200 border border-stone-200 rounded-lg overflow-hidden">
          {MODERN_PRACTICE_PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div key={pillar.index} className="bg-[#FAF9F6] p-5 flex flex-col justify-between gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-medium text-[#B58938] tabular-nums">
                    {pillar.index}
                  </span>
                  <Icon className="w-4 h-4 text-[#1B4332]" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[#080D1B]">{pillar.title}</h3>
                  <p className="text-xs text-stone-600 leading-relaxed mt-1">{pillar.detail}</p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Category Filter Tabs + Count */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
          <div
            role="tablist"
            aria-label="Filter Cake Farms activities"
            className="flex flex-wrap items-center gap-1.5 p-1.5 bg-[#F2EFE9] border border-stone-200 rounded-lg"
          >
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={activeCategory === cat}
                onClick={() => setActiveCategory(cat)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  activeCategory === cat
                    ? 'bg-[#080D1B] text-white'
                    : 'text-stone-700 hover:text-[#080D1B]'
                }`}
              >
                {cat === 'All' ? 'All Field Updates' : cat}
              </button>
            ))}
          </div>

          <p className="font-mono text-xs text-stone-500 tabular-nums">
            {filteredPosts.length} {filteredPosts.length === 1 ? 'field report' : 'field reports'}
          </p>
        </div>

        {/* Empty State or Bento Grid */}
        {filteredPosts.length === 0 ? (
          <div className="mt-8 p-10 bg-[#FAF9F6] border border-stone-200 rounded-lg text-center">
            <p className="font-display text-2xl font-semibold text-[#080D1B] mb-2">
              No field updates in this category yet
            </p>
            <p className="text-sm text-stone-600">
              Select another field category above to inspect Cake Farms operations.
            </p>
          </div>
        ) : (
          <div className="mt-8 space-y-7">
            {/* Lead Featured Modern Farm Spotlight */}
            {featuredPost && (
              <article className="group bg-[#FAF9F6] border border-stone-200 rounded-xl overflow-hidden grid grid-cols-1 md:grid-cols-12 items-stretch">
                <button
                  type="button"
                  onClick={() => setSelectedPost(featuredPost)}
                  className="md:col-span-6 lg:col-span-7 relative aspect-[4/3] md:aspect-auto md:min-h-[340px] lg:min-h-[380px] overflow-hidden bg-stone-200 cursor-pointer text-left"
                >
                  <SmartImage
                    src={featuredPost.photoUrl}
                    alt={`${featuredPost.title} — ${featuredPost.location}`}
                    loading="eager"
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                    fallbackTitle={featuredPost.title}
                    fallbackSubtitle={featuredPost.location}
                  />
                  <div
                    className="absolute inset-x-0 bottom-0 h-20 photo-caption-scrim pointer-events-none"
                    aria-hidden="true"
                  />
                  <div className="absolute bottom-3.5 left-4 right-4 flex items-center justify-between gap-2 text-xs font-mono text-white">
                    <span className="text-[#D4AA54]">Click to inspect full resolution</span>
                  </div>
                </button>

                <div className="md:col-span-6 lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between gap-6">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#1B4332]">
                      <span>{featuredPost.category}</span>
                    </div>

                    <h3
                      className="font-display text-2xl sm:text-3xl font-semibold text-[#080D1B] leading-snug mt-2"
                      style={{ textWrap: 'balance' }}
                    >
                      {featuredPost.title}
                    </h3>

                    <p className="inline-flex items-center gap-1.5 text-xs text-stone-500 mt-2">
                      <MapPin className="w-3.5 h-3.5 text-[#B58938] shrink-0" />
                      <span>{featuredPost.location}</span>
                    </p>

                    <p className="text-sm sm:text-base text-stone-700 leading-relaxed mt-4">
                      {featuredPost.caption}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-stone-200 flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setSelectedPost(featuredPost)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#080D1B] hover:text-[#1B4332] cursor-pointer"
                    >
                      <span>View Field Photo</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            )}

            {/* Supporting Activities Grid */}
            {secondaryPosts.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
                {secondaryPosts.map((post) => (
                  <article
                    key={post.id}
                    className="group bg-[#FAF9F6] border border-stone-200 rounded-lg overflow-hidden flex flex-col justify-between"
                  >
                    <div>
                      <button
                        type="button"
                        onClick={() => setSelectedPost(post)}
                        className="relative block w-full aspect-[4/3] overflow-hidden bg-stone-200 cursor-pointer text-left"
                      >
                        <SmartImage
                          src={post.photoUrl}
                          alt={`${post.title} — ${post.location}`}
                          loading="lazy"
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                          fallbackTitle={post.title}
                          fallbackSubtitle={post.location}
                        />
                        <div
                          className="absolute inset-x-0 bottom-0 h-16 photo-caption-scrim pointer-events-none"
                          aria-hidden="true"
                        />
                        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 text-[11px] font-mono text-white">
                          <span className="truncate text-[#D4AA54]">{post.category}</span>
                        </div>
                      </button>

                      <div className="p-5">
                        <h3 className="font-display text-2xl font-semibold text-[#080D1B] leading-snug">
                          {post.title}
                        </h3>
                        <p className="inline-flex items-center gap-1.5 text-xs text-stone-500 mt-1.5">
                          <MapPin className="w-3.5 h-3.5 text-[#B58938] shrink-0" />
                          <span>{post.location}</span>
                        </p>
                        <p className="text-sm text-stone-700 leading-relaxed mt-3">
                          {post.caption}
                        </p>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Lightbox Photo Preview with Prev / Next */}
      {selectedPost && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label={selectedPost.title}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setSelectedPost(null);
            }
          }}
        >
          <div className="bg-white rounded-xl max-w-3xl w-full max-h-[92vh] overflow-y-auto border border-stone-300 shadow-2xl">
            <div className="relative aspect-[4/3] max-h-[58vh] bg-[#080D1B]">
              <SmartImage
                src={selectedPost.photoUrl}
                alt={selectedPost.title}
                className="w-full h-full object-contain bg-[#080D1B]"
                fallbackTitle={selectedPost.title}
              />
              <button
                type="button"
                onClick={() => setSelectedPost(null)}
                aria-label="Close photo preview"
                className="absolute top-3 right-3 w-10 h-10 rounded-md bg-[#080D1B]/85 text-white hover:bg-[#080D1B] flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              {filteredPosts.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => stepSelectedPost(-1)}
                    aria-label="Previous field photo"
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-md bg-[#080D1B]/80 text-white hover:bg-[#080D1B] flex items-center justify-center cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => stepSelectedPost(1)}
                    aria-label="Next field photo"
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-md bg-[#080D1B]/80 text-white hover:bg-[#080D1B] flex items-center justify-center cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>
            <div className="p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-[#B58938] mb-1">
                <span>
                  {selectedPost.category}
                  {filteredPosts.length > 1 && selectedIndex >= 0
                    ? ` · ${selectedIndex + 1} / ${filteredPosts.length}`
                    : ''}
                </span>
              </div>
              <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[#080D1B]">
                {selectedPost.title}
              </h3>
              <p className="inline-flex items-center gap-1.5 text-xs text-stone-500 mt-1 mb-3">
                <MapPin className="w-3.5 h-3.5 text-[#B58938]" />
                <span>{selectedPost.location}</span>
              </p>
              <p className="text-sm sm:text-base text-stone-700 leading-relaxed">
                {selectedPost.caption}
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
