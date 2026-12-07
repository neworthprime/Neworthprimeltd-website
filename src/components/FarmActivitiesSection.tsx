import { ChangeEvent, FormEvent, useState } from 'react';
import { User } from 'firebase/auth';
import {
  ArrowUpRight,
  Calendar,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Droplets,
  Edit3,
  ImagePlus,
  LogIn,
  MapPin,
  PackageCheck,
  Plus,
  ShieldCheck,
  Sprout,
  Trash2,
  X,
} from 'lucide-react';
import {
  AVAILABLE_ASSET_PRESETS,
  FarmActivityPost,
  isSafePhotoOrAssetUrl,
} from '../data/companyData';
import {
  compressImageToDataUrl,
  deleteFarmActivity,
  saveFarmActivity,
} from '../services/siteContentService';
import { SmartImage } from './SmartImage';

interface FarmActivitiesSectionProps {
  posts: FarmActivityPost[];
  user: User | null;
  canManageFarmPhotos: boolean;
  onSignIn: () => Promise<void>;
  onPostsChange: (nextPosts: FarmActivityPost[]) => void;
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
    title: 'Solar Packhouse Grading',
    detail: 'Stainless sorting tables, digital scaling, and ventilated Grade-A crates.',
    icon: PackageCheck,
  },
  {
    index: '04',
    title: 'Batch Field Traceability',
    detail: 'Documented Agona Asafo Odumase harvest loads linked to Eulogia fleet.',
    icon: ClipboardCheck,
  },
];

export function FarmActivitiesSection({
  posts,
  user,
  canManageFarmPhotos,
  onSignIn,
  onPostsChange,
}: FarmActivitiesSectionProps) {
  const [activeCategory, setActiveCategory] = useState<'All' | FarmActivityPost['category']>('All');
  const [selectedPost, setSelectedPost] = useState<FarmActivityPost | null>(null);
  const [editorModalOpen, setEditorModalOpen] = useState(false);
  const [editingPostId, setEditingPostId] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<FarmActivityPost['category']>('Pineapple Cultivation');
  const [activityDate, setActivityDate] = useState(() =>
    new Date().toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
  );
  const [location, setLocation] = useState('Agona Asafo Odumase, Central Region');
  const [caption, setCaption] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [sortOrder, setSortOrder] = useState<number>(1);
  const [processingPhoto, setProcessingPhoto] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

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

  const openCreateModal = () => {
    setEditingPostId(null);
    setTitle('');
    setCategory('Pineapple Cultivation');
    setActivityDate(
      new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
    );
    setLocation('Agona Asafo Odumase, Central Region');
    setCaption('');
    setPhotoUrl('');
    setSortOrder(posts.length + 1);
    setFormError('');
    setEditorModalOpen(true);
  };

  const openEditModal = (post: FarmActivityPost) => {
    setEditingPostId(post.id);
    setTitle(post.title);
    setCategory(post.category);
    setActivityDate(post.activityDate);
    setLocation(post.location);
    setCaption(post.caption);
    setPhotoUrl(post.photoUrl);
    setSortOrder(post.sortOrder);
    setFormError('');
    setEditorModalOpen(true);
  };

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError('');
    setProcessingPhoto(true);
    try {
      const compressed = await compressImageToDataUrl(file);
      setPhotoUrl(compressed);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to process image file.');
    } finally {
      setProcessingPhoto(false);
    }
  };

  const handleSavePost = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError('');

    if (!user || !canManageFarmPhotos) {
      setFormError('Only the verified site Administrator can publish or modify farm updates.');
      return;
    }

    if (title.trim().length < 2) {
      setFormError('Please enter a short descriptive title for the farm activity.');
      return;
    }

    if (caption.trim().length < 5) {
      setFormError('Please include a brief field description (at least 5 characters).');
      return;
    }

    if (!isSafePhotoOrAssetUrl(photoUrl)) {
      setFormError('Please upload a farm photo from your device or enter a valid https:// photo URL.');
      return;
    }

    const postId = editingPostId || `farm_${Date.now()}`;
    const payload: FarmActivityPost = {
      id: postId,
      title: title.trim(),
      category,
      activityDate: activityDate.trim() || 'Recent',
      location: location.trim() || 'Agona Asafo Odumase, Central Region',
      caption: caption.trim(),
      photoUrl: photoUrl.trim(),
      sortOrder: Number(sortOrder) || 1,
      updatedAtText: 'Just now',
    };

    setSaving(true);
    try {
      await saveFarmActivity(payload, user.uid);
      const nextPosts = editingPostId
        ? posts.map((p) => (p.id === editingPostId ? payload : p))
        : [payload, ...posts];
      nextPosts.sort((a, b) => a.sortOrder - b.sortOrder);
      onPostsChange(nextPosts);
      setEditorModalOpen(false);
      setStatusMessage(
        editingPostId
          ? 'Farm activity photo updated and published.'
          : 'New farming activity photo published.'
      );
      window.setTimeout(() => setStatusMessage(''), 4500);
    } catch {
      setFormError('Unable to publish photo update. Only the verified Administrator can upload or edit farm photos.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeletePost = async (postId: string) => {
    if (!user || !canManageFarmPhotos) return;
    try {
      await deleteFarmActivity(postId);
      onPostsChange(posts.filter((p) => p.id !== postId));
      if (selectedPost?.id === postId) setSelectedPost(null);
      setStatusMessage('Farm activity photo removed.');
      window.setTimeout(() => setStatusMessage(''), 4000);
    } catch {
      setStatusMessage('Could not delete post from database.');
    }
  };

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
              Modernized pineapple &amp; livestock operations in Agona Asafo Odumase.
            </h2>
            <p className="text-sm sm:text-base text-stone-600 mt-3 leading-relaxed">
              Live field documentation across our 20-acre drip-irrigated pineapple estate,
              ventilated bio-secure livestock housing, solar packhouse grading tables, and scheduled
              Central-to-Accra harvests.
            </p>
          </div>

          {canManageFarmPhotos && (
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#1B4332] hover:bg-[#143326] rounded-md transition-colors cursor-pointer whitespace-nowrap"
              >
                <Camera className="w-4 h-4 text-[#D4AA54]" />
                <span>Post / Update Farm Photo</span>
              </button>
            </div>
          )}
        </div>

        {/* Modern Agritech Systems Strip */}
        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-stone-200 rounded-lg bg-[#FAF9F6] divide-y sm:divide-y-0 sm:divide-x divide-stone-200 overflow-hidden">
          {MODERN_PRACTICE_PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div key={pillar.index} className="p-5 flex flex-col justify-between gap-2">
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

          <div className="flex items-center gap-4">
            {statusMessage && (
              <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1B4332]">
                <Check className="w-4 h-4" />
                <span>{statusMessage}</span>
              </p>
            )}
            <p className="font-mono text-xs text-stone-500 tabular-nums">
              {filteredPosts.length} {filteredPosts.length === 1 ? 'field report' : 'field reports'}
            </p>
          </div>
        </div>

        {/* Empty State or Bento Grid */}
        {filteredPosts.length === 0 ? (
          <div className="mt-8 p-10 bg-[#FAF9F6] border border-stone-200 rounded-lg text-center">
            <p className="font-display text-2xl font-semibold text-[#080D1B] mb-2">
              No field updates in this category yet
            </p>
            <p className="text-sm text-stone-600 mb-5">
              Only the verified site Administrator can publish new field photographs here.
            </p>
            {canManageFarmPhotos && (
              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#080D1B] rounded-md cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Farm Photo</span>
              </button>
            )}
          </div>
        ) : (
          <div className="mt-8 space-y-7">
            {/* Lead Featured Modern Farm Spotlight */}
            {featuredPost && (
              <article className="group bg-[#FAF9F6] border border-stone-200 rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
                <button
                  type="button"
                  onClick={() => setSelectedPost(featuredPost)}
                  className="lg:col-span-7 relative aspect-[4/3] lg:aspect-auto lg:min-h-[380px] overflow-hidden bg-stone-200 cursor-pointer text-left"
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
                    className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#080D1B]/75 to-transparent pointer-events-none"
                    aria-hidden="true"
                  />
                  <div className="absolute bottom-3.5 left-4 right-4 flex items-center justify-between gap-2 text-xs font-mono text-white">
                    <span className="text-[#D4AA54]">Click to inspect full resolution</span>
                    <span className="tabular-nums">{featuredPost.activityDate}</span>
                  </div>
                </button>

                <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between gap-6">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#1B4332]">
                      <span>{featuredPost.category}</span>
                      <span aria-hidden="true" className="text-stone-400">
                        ·
                      </span>
                      <span className="text-stone-600 tabular-nums">
                        {featuredPost.activityDate}
                      </span>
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

                    {canManageFarmPhotos && (
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => openEditModal(featuredPost)}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#080D1B] hover:text-[#1B4332] cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Update</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeletePost(featuredPost.id)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-red-700 hover:underline cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Remove</span>
                        </button>
                      </div>
                    )}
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
                          className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#080D1B]/75 to-transparent pointer-events-none"
                          aria-hidden="true"
                        />
                        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 text-[11px] font-mono text-white">
                          <span className="truncate text-[#D4AA54]">{post.category}</span>
                          <span className="shrink-0 tabular-nums">{post.activityDate}</span>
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

                    {canManageFarmPhotos && (
                      <div className="px-5 py-3 border-t border-stone-200 bg-white flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(post)}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#080D1B] hover:text-[#1B4332] cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Update Photo / Caption</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeletePost(post.id)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-red-700 hover:underline cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Remove</span>
                        </button>
                      </div>
                    )}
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
        >
          <div className="bg-white rounded-xl max-w-3xl w-full overflow-hidden border border-stone-300 shadow-2xl">
            <div className="relative aspect-[4/3] bg-[#080D1B]">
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
                <span className="inline-flex items-center gap-1.5 text-stone-500 tabular-nums">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>{selectedPost.activityDate}</span>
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

      {/* Upload / Update Farm Photo Modal */}
      {editorModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Post or update farming activity photo"
        >
          <div className="bg-[#FAF9F6] rounded-xl max-w-xl w-full max-h-[92vh] flex flex-col border border-stone-300 shadow-2xl overflow-hidden">
            <div className="px-6 py-4 bg-[#080D1B] text-white flex items-center justify-between gap-4">
              <div>
                <p className="font-mono text-[11px] text-[#D4AA54]">
                  CAKE FARMS FIELD REPORTER
                </p>
                <h3 className="font-display text-2xl font-semibold">
                  {editingPostId ? 'Update Farm Activity Photo' : 'Post New Farm Activity'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditorModalOpen(false)}
                aria-label="Close modal"
                className="w-9 h-9 rounded-md bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4">
              {!user || !canManageFarmPhotos ? (
                <div className="bg-white border border-stone-200 rounded-lg p-6 text-center space-y-3">
                  <Camera className="w-10 h-10 text-[#1B4332] mx-auto" />
                  <h4 className="font-display text-2xl font-semibold text-[#080D1B]">
                    Administrator Sign-In Required
                  </h4>
                  <p className="text-sm text-stone-600 leading-relaxed">
                    {user
                      ? `Signed in as ${user.email}. Only the verified site Administrator is allowed to upload, update, or remove Cake Farms photos.`
                      : 'Sign in with your verified Neworth Prime Administrator Google account to upload and update Cake Farms photos.'}
                  </p>
                  {!user && (
                    <button
                      type="button"
                      onClick={() => void onSignIn()}
                      className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#080D1B] hover:bg-[#162038] rounded-md cursor-pointer"
                    >
                      <LogIn className="w-4 h-4" />
                      <span>Admin Sign In with Google</span>
                    </button>
                  )}
                </div>
              ) : (
                <form onSubmit={handleSavePost} className="space-y-4">
                  {formError && (
                    <div
                      role="alert"
                      className="px-4 py-2.5 text-xs text-red-900 bg-red-50 border border-red-200 rounded-md"
                    >
                      {formError}
                    </div>
                  )}

                  {/* Photo Upload + Preview */}
                  <div className="bg-white border border-stone-200 rounded-lg p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <label className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-[#1B4332] hover:bg-[#143326] rounded-md cursor-pointer">
                        <ImagePlus className="w-4 h-4" />
                        <span>
                          {processingPhoto ? 'Optimizing photo...' : 'Upload Photo from Device'}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleFileUpload}
                          className="hidden"
                        />
                      </label>
                      <span className="text-[11px] text-stone-500">
                        Auto-compressed for fast Ghanaian mobile loading
                      </span>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                        Or paste HTTPS photo URL / choose preset
                      </label>
                      <input
                        type="text"
                        value={photoUrl}
                        onChange={(e) => setPhotoUrl(e.target.value)}
                        placeholder="https://... or /src/assets/images/..."
                        className="w-full px-3 py-2 text-xs font-mono bg-[#FAF9F6] border border-stone-300 rounded-md"
                      />
                      <select
                        value=""
                        onChange={(e) => {
                          if (e.target.value) setPhotoUrl(e.target.value);
                        }}
                        className="mt-1.5 w-full px-2.5 py-1.5 text-[11px] bg-[#F2EFE9] border border-stone-300 rounded-md"
                      >
                        <option value="">Choose built-in site image...</option>
                        {AVAILABLE_ASSET_PRESETS.slice(0, 11).map((asset) => (
                          <option key={asset.url} value={asset.url}>
                            {asset.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    {photoUrl && isSafePhotoOrAssetUrl(photoUrl) && (
                      <div className="aspect-[16/9] rounded-md overflow-hidden border border-stone-200 bg-stone-100">
                        <img
                          src={photoUrl}
                          alt="Selected farm activity preview"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">
                      Activity Title *
                    </label>
                    <input
                      type="text"
                      required
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g. Solar Drip Irrigation Inspection & Livestock Feeding"
                      className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-md"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">
                        Activity Category
                      </label>
                      <select
                        value={category}
                        onChange={(e) =>
                          setCategory(e.target.value as FarmActivityPost['category'])
                        }
                        className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-md"
                      >
                        <option value="Pineapple Cultivation">Pineapple Cultivation</option>
                        <option value="Livestock & Animal Care">Livestock &amp; Animal Care</option>
                        <option value="Harvest & Processing">Harvest &amp; Processing</option>
                        <option value="General Farm Update">General Farm Update</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">
                        Date Label
                      </label>
                      <input
                        type="text"
                        value={activityDate}
                        onChange={(e) => setActivityDate(e.target.value)}
                        placeholder="e.g. 12 Nov 2026"
                        className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-md"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-stone-700 mb-1">
                        Farm Location
                      </label>
                      <input
                        type="text"
                        value={location}
                        onChange={(e) => setLocation(e.target.value)}
                        className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-md"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">
                        Display Order
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={999}
                        value={sortOrder}
                        onChange={(e) => setSortOrder(Number(e.target.value) || 1)}
                        className="w-full px-3 py-2 text-sm font-mono bg-white border border-stone-300 rounded-md"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">
                      Field Caption / Notes *
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={caption}
                      onChange={(e) => setCaption(e.target.value)}
                      placeholder="Describe the drip irrigation stage, livestock housing care, or packhouse grading..."
                      className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-md"
                    />
                  </div>

                  <div className="pt-2 flex items-center justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => setEditorModalOpen(false)}
                      className="px-4 py-2 text-xs font-semibold text-stone-700 bg-stone-200 hover:bg-stone-300 rounded-md cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={saving || processingPhoto}
                      className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#1B4332] hover:bg-[#143326] rounded-md cursor-pointer disabled:opacity-50"
                    >
                      <Check className="w-4 h-4" />
                      <span>{saving ? 'Publishing...' : 'Publish Farm Photo'}</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
