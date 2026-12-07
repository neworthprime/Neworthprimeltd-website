import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import {
  DEFAULT_DIVISIONS,
  DEFAULT_FARM_ACTIVITIES,
  DEFAULT_SITE_SETTINGS,
  DEFAULT_STAFF_ACCOUNTS,
  DESIGNATION_PRESETS,
  DivisionItem,
  FarmActivityPost,
  InquiryRecord,
  isSafeAssetUrl,
  isSafePhotoOrAssetUrl,
  SiteSettingsData,
  STAFF_DOMAIN,
  StaffAccount,
  StaffDirectoryEntry,
  StaffMessage,
  upgradeLegacyPhotoPath,
} from '../data/companyData';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';

const SETTINGS_COLLECTION = 'siteSettings';
const CORPORATE_DOC_ID = 'corporate';
const DIVISIONS_COLLECTION = 'divisions';
const FARM_ACTIVITIES_COLLECTION = 'farmActivities';
const INQUIRIES_COLLECTION = 'inquiries';
const ADMINS_COLLECTION = 'admins';
const STAFF_DIRECTORY_COLLECTION = 'staffDirectory';
const STAFF_ACCOUNTS_COLLECTION = 'staffAccounts';
const STAFF_CLAIMS_COLLECTION = 'staffClaims';
const STAFF_MESSAGES_COLLECTION = 'staffMessages';

export async function checkIsAdminUser(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (user.email?.toLowerCase() === 'boldambrose@gmail.com') return true;
  const path = `${ADMINS_COLLECTION}/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, ADMINS_COLLECTION, user.uid));
    return snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function loadPublicSiteContent(): Promise<{
  settings: SiteSettingsData;
  divisions: DivisionItem[];
  fromCloud: boolean;
}> {
  let settings: SiteSettingsData = DEFAULT_SITE_SETTINGS;
  let divisions: DivisionItem[] = DEFAULT_DIVISIONS;
  let fromCloud = false;

  try {
    const settingsSnap = await getDoc(doc(db, SETTINGS_COLLECTION, CORPORATE_DOC_ID));
    if (settingsSnap.exists()) {
      const data = settingsSnap.data() as Partial<SiteSettingsData>;
      const resolvedEmail =
        data.email && !/@outlook\.com$/i.test(data.email.trim())
          ? data.email
          : DEFAULT_SITE_SETTINGS.email;
      settings = {
        ...DEFAULT_SITE_SETTINGS,
        ...data,
        email: resolvedEmail,
        heroPhoto: data.heroPhoto
          ? upgradeLegacyPhotoPath(data.heroPhoto)
          : DEFAULT_SITE_SETTINGS.heroPhoto,
        strategicPriorities:
          Array.isArray(data.strategicPriorities) && data.strategicPriorities.length > 0
            ? data.strategicPriorities
            : DEFAULT_SITE_SETTINGS.strategicPriorities,
      };
      fromCloud = true;
    }
  } catch (error) {
    console.warn('Using default corporate profile until cloud settings are published.', error);
  }

  try {
    const divisionsQuery = query(
      collection(db, DIVISIONS_COLLECTION),
      orderBy('order', 'asc'),
      limit(25)
    );
    const divisionsSnap = await getDocs(divisionsQuery);
    if (!divisionsSnap.empty) {
      divisions = divisionsSnap.docs.map((d) => {
        const raw = d.data() as Partial<DivisionItem>;
        const upgradedPhoto = raw.photo ? upgradeLegacyPhotoPath(raw.photo) : '';
        return {
          id: d.id,
          order: typeof raw.order === 'number' ? raw.order : 1,
          index: raw.index || '01',
          name: raw.name || 'Division',
          shortName: raw.shortName || raw.name || 'Division',
          sector: raw.sector || '',
          location: raw.location || '',
          region: raw.region || 'Ghana',
          tagline: raw.tagline || '',
          logo: raw.logo && isSafeAssetUrl(raw.logo) ? raw.logo : DEFAULT_SITE_SETTINGS.mainLogo,
          photo:
            upgradedPhoto && isSafeAssetUrl(upgradedPhoto)
              ? upgradedPhoto
              : DEFAULT_SITE_SETTINGS.heroPhoto,
          photoAlt: raw.photoAlt || raw.name || 'Neworth Prime Division',
          summary: raw.summary || '',
          keyMetricLabel: raw.keyMetricLabel || 'Operations',
          keyMetricValue: raw.keyMetricValue || '',
          capabilities:
            Array.isArray(raw.capabilities) && raw.capabilities.length > 0
              ? raw.capabilities
              : ['Core business operations'],
        };
      });
      fromCloud = true;
    }
  } catch (error) {
    console.warn('Using default divisions until cloud divisions are published.', error);
  }

  return { settings, divisions, fromCloud };
}

function buildValidatedSettingsPayload(settings: SiteSettingsData, uid: string) {
  return {
    companyName: settings.companyName.trim().slice(0, 120),
    shortName: settings.shortName.trim().slice(0, 80),
    welcomeGreeting: settings.welcomeGreeting.trim().slice(0, 140),
    heroHeadline: settings.heroHeadline.trim().slice(0, 220),
    heroSubheadline: settings.heroSubheadline.trim().slice(0, 500),
    heroPhoto: isSafeAssetUrl(settings.heroPhoto)
      ? settings.heroPhoto.trim().slice(0, 600)
      : DEFAULT_SITE_SETTINGS.heroPhoto,
    mainLogo: isSafeAssetUrl(settings.mainLogo)
      ? settings.mainLogo.trim().slice(0, 600)
      : DEFAULT_SITE_SETTINGS.mainLogo,
    tagline: settings.tagline.trim().slice(0, 200),
    vision: settings.vision.trim().slice(0, 600),
    mission: settings.mission.trim().slice(0, 600),
    footprintTitle: settings.footprintTitle.trim().slice(0, 200),
    footprintSummary: settings.footprintSummary.trim().slice(0, 600),
    centralRegionTitle: settings.centralRegionTitle.trim().slice(0, 120),
    centralRegionSummary: settings.centralRegionSummary.trim().slice(0, 400),
    greaterAccraTitle: settings.greaterAccraTitle.trim().slice(0, 120),
    greaterAccraSummary: settings.greaterAccraSummary.trim().slice(0, 400),
    registrationNo: settings.registrationNo.trim().slice(0, 60),
    tin: settings.tin.trim().slice(0, 60),
    companyType: settings.companyType.trim().slice(0, 80),
    incorporatedDate: settings.incorporatedDate.trim().slice(0, 60),
    registeredIn: settings.registeredIn.trim().slice(0, 80),
    isicCode: settings.isicCode.trim().slice(0, 180),
    registeredAddress: settings.registeredAddress.trim().slice(0, 250),
    digitalAddress: settings.digitalAddress.trim().slice(0, 40),
    postalAddress: settings.postalAddress.trim().slice(0, 120),
    email: settings.email.trim().slice(0, 120),
    primaryPhoneDisplay: settings.primaryPhoneDisplay.trim().slice(0, 40),
    primaryPhoneRaw: settings.primaryPhoneRaw.replace(/[^\d]/g, '').slice(0, 30) || '233244100909',
    secondaryPhoneDisplay: settings.secondaryPhoneDisplay.trim().slice(0, 40),
    secondaryPhoneRaw:
      settings.secondaryPhoneRaw.replace(/[^\d]/g, '').slice(0, 30) || '233559194142',
    founderName: settings.founderName.trim().slice(0, 120),
    founderRole: settings.founderRole.trim().slice(0, 120),
    founderBio: settings.founderBio.trim().slice(0, 500),
    secretaryName: settings.secretaryName.trim().slice(0, 120),
    secretaryRole: settings.secretaryRole.trim().slice(0, 120),
    secretaryBio: settings.secretaryBio.trim().slice(0, 500),
    estateAcreageLabel: settings.estateAcreageLabel.trim().slice(0, 40),
    estateAcreageDesc: settings.estateAcreageDesc.trim().slice(0, 120),
    strategicPriorities: settings.strategicPriorities
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 10),
    updatedBy: uid,
    updatedAt: serverTimestamp(),
  };
}

function buildValidatedDivisionPayload(division: DivisionItem, uid: string) {
  return {
    order: Number(division.order) || 1,
    index: division.index.trim().slice(0, 10) || '01',
    name: division.name.trim().slice(0, 120),
    shortName: division.shortName.trim().slice(0, 60),
    sector: division.sector.trim().slice(0, 120),
    location: division.location.trim().slice(0, 120),
    region: division.region.trim().slice(0, 120),
    tagline: division.tagline.trim().slice(0, 180),
    logo: isSafeAssetUrl(division.logo)
      ? division.logo.trim().slice(0, 600)
      : DEFAULT_SITE_SETTINGS.mainLogo,
    photo: isSafeAssetUrl(division.photo)
      ? division.photo.trim().slice(0, 600)
      : DEFAULT_SITE_SETTINGS.heroPhoto,
    photoAlt: division.photoAlt.trim().slice(0, 240) || division.name.trim().slice(0, 120),
    summary: division.summary.trim().slice(0, 700),
    keyMetricLabel: division.keyMetricLabel.trim().slice(0, 80),
    keyMetricValue: division.keyMetricValue.trim().slice(0, 120),
    capabilities: division.capabilities
      .map((c) => c.trim())
      .filter(Boolean)
      .slice(0, 12),
    updatedBy: uid,
    updatedAt: serverTimestamp(),
  };
}

export async function saveSiteSettingsToCloud(
  settings: SiteSettingsData,
  uid: string
): Promise<void> {
  const path = `${SETTINGS_COLLECTION}/${CORPORATE_DOC_ID}`;
  try {
    const payload = buildValidatedSettingsPayload(settings, uid);
    await setDoc(doc(db, SETTINGS_COLLECTION, CORPORATE_DOC_ID), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveDivisionToCloud(division: DivisionItem, uid: string): Promise<void> {
  const safeId = division.id.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128);
  const path = `${DIVISIONS_COLLECTION}/${safeId}`;
  try {
    const payload = buildValidatedDivisionPayload(division, uid);
    await setDoc(doc(db, DIVISIONS_COLLECTION, safeId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteDivisionFromCloud(divisionId: string): Promise<void> {
  const path = `${DIVISIONS_COLLECTION}/${divisionId}`;
  try {
    await deleteDoc(doc(db, DIVISIONS_COLLECTION, divisionId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function publishFullSiteToCloud(
  settings: SiteSettingsData,
  divisions: DivisionItem[],
  uid: string
): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.set(
      doc(db, SETTINGS_COLLECTION, CORPORATE_DOC_ID),
      buildValidatedSettingsPayload(settings, uid)
    );
    divisions.forEach((division) => {
      const safeId = division.id.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128);
      batch.set(
        doc(db, DIVISIONS_COLLECTION, safeId),
        buildValidatedDivisionPayload(division, uid)
      );
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'batch_publish');
  }
}

// --- Farm Activities Photo Gallery ---

export async function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Unsupported image format.'));
      img.onload = () => {
        const maxWidth = 1100;
        const maxHeight = 825;
        let { width, height } = img;
        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas compression unavailable.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);

        const qualities = [0.78, 0.66, 0.54, 0.42];
        for (const q of qualities) {
          const dataUrl = canvas.toDataURL('image/jpeg', q);
          if (dataUrl.length <= 320000) {
            resolve(dataUrl);
            return;
          }
        }
        reject(new Error('Photo file is too large even after compression. Please pick a smaller photo.'));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function buildValidatedFarmPostPayload(post: FarmActivityPost, uid: string) {
  const validCategories: FarmActivityPost['category'][] = [
    'Pineapple Cultivation',
    'Livestock & Animal Care',
    'Harvest & Processing',
    'General Farm Update',
  ];
  const category = validCategories.includes(post.category)
    ? post.category
    : 'General Farm Update';
  const safePhoto = isSafePhotoOrAssetUrl(post.photoUrl)
    ? post.photoUrl.trim().slice(0, 350000)
    : DEFAULT_FARM_ACTIVITIES[0].photoUrl;

  return {
    title: post.title.trim().slice(0, 140),
    category,
    activityDate: post.activityDate.trim().slice(0, 40) || 'Recent',
    location: post.location.trim().slice(0, 120) || 'Agona Asafo Odumase, Central Region',
    caption: post.caption.trim().slice(0, 600),
    photoUrl: safePhoto,
    sortOrder: Math.max(0, Math.min(1000, Number(post.sortOrder) || 1)),
    updatedBy: uid,
    updatedAt: serverTimestamp(),
  };
}

export async function loadFarmActivities(): Promise<{
  posts: FarmActivityPost[];
  fromCloud: boolean;
}> {
  try {
    const q = query(
      collection(db, FARM_ACTIVITIES_COLLECTION),
      orderBy('sortOrder', 'asc'),
      limit(20)
    );
    const snap = await getDocs(q);
    if (!snap.empty) {
      const LEGACY_FARM_TITLES = new Set([
        '20-Acre Sugar Loaf & MD2 Pineapple Cultivation',
        'Integrated Animal & Livestock Pens',
        'Farm-Gate Grading & Accra Corridor Dispatch',
      ]);
      const allLegacyDefault = snap.docs.every((d) =>
        LEGACY_FARM_TITLES.has(String(d.data().title || ''))
      );
      if (allLegacyDefault) {
        return { posts: DEFAULT_FARM_ACTIVITIES, fromCloud: true };
      }

      const posts: FarmActivityPost[] = snap.docs.map((d) => {
        const raw = d.data();
        let updatedAtText = '';
        if (raw.updatedAt instanceof Timestamp) {
          updatedAtText = raw.updatedAt.toDate().toLocaleDateString('en-GB', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          });
        }
        const rawTitle = String(raw.title || 'Farm Field Update');
        const modernSeedMatch = LEGACY_FARM_TITLES.has(rawTitle)
          ? DEFAULT_FARM_ACTIVITIES.find((item) => item.id === d.id)
          : undefined;
        if (modernSeedMatch) {
          return {
            ...modernSeedMatch,
            updatedAtText,
          };
        }
        const rawUrl = String(raw.photoUrl || '');
        return {
          id: d.id,
          title: rawTitle,
          category: (raw.category as FarmActivityPost['category']) || 'General Farm Update',
          activityDate: String(raw.activityDate || ''),
          location: String(raw.location || 'Agona Asafo Odumase, Central Region'),
          caption: String(raw.caption || ''),
          photoUrl: isSafePhotoOrAssetUrl(rawUrl)
            ? upgradeLegacyPhotoPath(rawUrl)
            : DEFAULT_FARM_ACTIVITIES[0].photoUrl,
          sortOrder: typeof raw.sortOrder === 'number' ? raw.sortOrder : 1,
          updatedAtText,
        };
      });
      return { posts, fromCloud: true };
    }
  } catch (error) {
    console.warn('Using default Cake Farms activities until updates are published.', error);
  }
  return { posts: DEFAULT_FARM_ACTIVITIES, fromCloud: false };
}

export async function saveFarmActivity(post: FarmActivityPost, uid: string): Promise<void> {
  const safeId = post.id.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128) || `farm_${Date.now()}`;
  const path = `${FARM_ACTIVITIES_COLLECTION}/${safeId}`;
  try {
    await setDoc(doc(db, FARM_ACTIVITIES_COLLECTION, safeId), buildValidatedFarmPostPayload(post, uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteFarmActivity(postId: string): Promise<void> {
  const path = `${FARM_ACTIVITIES_COLLECTION}/${postId}`;
  try {
    await deleteDoc(doc(db, FARM_ACTIVITIES_COLLECTION, postId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedDefaultFarmActivities(uid: string): Promise<void> {
  try {
    const batch = writeBatch(db);
    DEFAULT_FARM_ACTIVITIES.forEach((post) => {
      batch.set(
        doc(db, FARM_ACTIVITIES_COLLECTION, post.id),
        buildValidatedFarmPostPayload(post, uid)
      );
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'seed_farm_activities');
  }
}

// --- Customer Inquiries ---

export async function submitPublicInquiry(input: {
  name: string;
  organization: string;
  contact: string;
  division: string;
  message: string;
}): Promise<void> {
  const id = `inq_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const path = `${INQUIRIES_COLLECTION}/${id}`;
  try {
    await setDoc(doc(db, INQUIRIES_COLLECTION, id), {
      name: input.name.trim().slice(0, 120),
      organization: input.organization.trim().slice(0, 140),
      contact: input.contact.trim().slice(0, 140),
      division: input.division.trim().slice(0, 120),
      message: input.message.trim().slice(0, 2000),
      status: 'new',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function loadAdminInquiries(): Promise<InquiryRecord[]> {
  try {
    const q = query(
      collection(db, INQUIRIES_COLLECTION),
      orderBy('createdAt', 'desc'),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const raw = d.data();
      let createdAtText = '';
      if (raw.createdAt instanceof Timestamp) {
        createdAtText = raw.createdAt.toDate().toLocaleDateString('en-GB', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        });
      }
      return {
        id: d.id,
        name: String(raw.name || ''),
        organization: String(raw.organization || ''),
        contact: String(raw.contact || ''),
        division: String(raw.division || ''),
        message: String(raw.message || ''),
        status: (raw.status as 'new' | 'reviewed' | 'archived') || 'new',
        createdAtText,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, INQUIRIES_COLLECTION);
  }
}

export async function updateInquiryStatus(
  id: string,
  status: 'new' | 'reviewed' | 'archived'
): Promise<void> {
  const path = `${INQUIRIES_COLLECTION}/${id}`;
  try {
    await updateDoc(doc(db, INQUIRIES_COLLECTION, id), { status });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteInquiry(id: string): Promise<void> {
  const path = `${INQUIRIES_COLLECTION}/${id}`;
  try {
    await deleteDoc(doc(db, INQUIRIES_COLLECTION, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Official @neworthprimeltd.com Staff Email System ---

export function sanitizeStaffHandle(rawHandle: string): string {
  const cleaned = rawHandle
    .trim()
    .toLowerCase()
    .replace(/@neworthprimeltd\.com$/i, '')
    .replace(/[^a-z0-9._-]/g, '');
  return cleaned.slice(0, 64);
}

export function buildOfficialEmail(handle: string): string {
  const clean = sanitizeStaffHandle(handle) || 'staff';
  return `${clean}@${STAFF_DOMAIN}`;
}

export function suggestHandleFromDesignation(designation: string): string {
  const trimmed = designation.trim();
  const preset = DESIGNATION_PRESETS.find(
    (p) => p.designation.toLowerCase() === trimmed.toLowerCase()
  );
  if (preset) return preset.defaultHandle;
  const slug = trimmed
    .toLowerCase()
    .replace(/&/g, ' ')
    .replace(/[^a-z0-9\s]+/g, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 3)
    .join('.');
  return sanitizeStaffHandle(slug) || 'official';
}

export function suggestHandleFromName(displayName: string): string {
  const parts = displayName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s]+/g, '')
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'official';
  if (parts.length === 1) return sanitizeStaffHandle(parts[0]);
  return sanitizeStaffHandle(`${parts[0]}.${parts[parts.length - 1]}`);
}

function buildStaffDirectoryPayload(account: StaffAccount, uid: string) {
  const handle = sanitizeStaffHandle(account.handle) || 'staff';
  const email = buildOfficialEmail(handle);
  return {
    handle,
    email,
    displayName: account.displayName.trim().slice(0, 120),
    title: account.title.trim().slice(0, 120),
    division: account.division.trim().slice(0, 120),
    active: Boolean(account.active),
    updatedBy: uid,
    updatedAt: serverTimestamp(),
  };
}

function buildStaffAccountPayload(account: StaffAccount, uid: string) {
  return {
    ...buildStaffDirectoryPayload(account, uid),
    linkedGoogleEmail: account.linkedGoogleEmail.trim().toLowerCase().slice(0, 120),
  };
}

export async function seedDefaultStaffAccounts(uid: string): Promise<void> {
  try {
    const batch = writeBatch(db);
    DEFAULT_STAFF_ACCOUNTS.forEach((acc) => {
      const safeId = acc.id.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128);
      batch.set(doc(db, STAFF_ACCOUNTS_COLLECTION, safeId), buildStaffAccountPayload(acc, uid));
      batch.set(doc(db, STAFF_DIRECTORY_COLLECTION, safeId), buildStaffDirectoryPayload(acc, uid));
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'seed_staff_accounts');
  }
}

export async function resolveStaffSession(
  user: User,
  isAdminUser: boolean
): Promise<{
  mailbox: StaffDirectoryEntry | null;
}> {
  if (!user.email || !user.emailVerified) {
    return { mailbox: null };
  }
  const userEmailLower = user.email.trim().toLowerCase();

  try {
    // Check if staffAccounts already exists; if admin opens portal on fresh project, seed defaults once
    if (isAdminUser) {
      const dirSnap = await getDocs(query(collection(db, STAFF_DIRECTORY_COLLECTION), limit(2)));
      if (dirSnap.empty) {
        await seedDefaultStaffAccounts(user.uid);
      }
    }

    // Look up matching staffAccount by linkedGoogleEmail (strictly permitted by Firestore rule)
    const matchingQuery = query(
      collection(db, STAFF_ACCOUNTS_COLLECTION),
      where('linkedGoogleEmail', '==', userEmailLower),
      where('active', '==', true),
      limit(1)
    );
    const matchingSnap = await getDocs(matchingQuery);

    if (!matchingSnap.empty) {
      const matchedDoc = matchingSnap.docs[0];
      const raw = matchedDoc.data();
      const entry: StaffDirectoryEntry = {
        id: matchedDoc.id,
        handle: String(raw.handle || ''),
        email: String(raw.email || ''),
        displayName: String(raw.displayName || ''),
        title: String(raw.title || ''),
        division: String(raw.division || ''),
        active: Boolean(raw.active),
      };

      // Sync verified UID claim for staffMessages authorization
      await setDoc(doc(db, STAFF_CLAIMS_COLLECTION, user.uid), {
        accountId: matchedDoc.id,
        mailboxEmail: entry.email,
        linkedGoogleEmail: userEmailLower,
        updatedAt: serverTimestamp(),
      });

      return { mailbox: entry };
    }

    // Fallback for bootstrapped admin if their account record was customized
    if (isAdminUser) {
      const fallback = DEFAULT_STAFF_ACCOUNTS[0];
      return {
        mailbox: {
          id: fallback.id,
          handle: fallback.handle,
          email: fallback.email,
          displayName: fallback.displayName,
          title: fallback.title,
          division: fallback.division,
          active: true,
        },
      };
    }

    // If official was removed or reassigned by Admin, revoke any previous UID claim
    try {
      await deleteDoc(doc(db, STAFF_CLAIMS_COLLECTION, user.uid));
    } catch {
      // Ignore if claim did not exist
    }

    return { mailbox: null };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `${STAFF_CLAIMS_COLLECTION}/${user.uid}`);
  }
}

export async function loadStaffDirectory(): Promise<StaffDirectoryEntry[]> {
  try {
    const snap = await getDocs(query(collection(db, STAFF_DIRECTORY_COLLECTION), limit(50)));
    return snap.docs.map((d) => {
      const raw = d.data();
      return {
        id: d.id,
        handle: String(raw.handle || ''),
        email: String(raw.email || ''),
        displayName: String(raw.displayName || ''),
        title: String(raw.title || ''),
        division: String(raw.division || ''),
        active: Boolean(raw.active),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, STAFF_DIRECTORY_COLLECTION);
  }
}

export async function loadAllStaffAccountsForAdmin(): Promise<StaffAccount[]> {
  try {
    const snap = await getDocs(query(collection(db, STAFF_ACCOUNTS_COLLECTION), limit(50)));
    return snap.docs.map((d) => {
      const raw = d.data();
      return {
        id: d.id,
        handle: String(raw.handle || ''),
        email: String(raw.email || ''),
        displayName: String(raw.displayName || ''),
        title: String(raw.title || ''),
        division: String(raw.division || ''),
        linkedGoogleEmail: String(raw.linkedGoogleEmail || ''),
        active: Boolean(raw.active),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, STAFF_ACCOUNTS_COLLECTION);
  }
}

export async function saveStaffAccount(account: StaffAccount, uid: string): Promise<void> {
  const safeId =
    account.id.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128) ||
    `staff_${Date.now()}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, STAFF_ACCOUNTS_COLLECTION, safeId), buildStaffAccountPayload(account, uid));
    batch.set(doc(db, STAFF_DIRECTORY_COLLECTION, safeId), buildStaffDirectoryPayload(account, uid));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${STAFF_ACCOUNTS_COLLECTION}/${safeId}`);
  }
}

export async function deleteStaffAccount(accountId: string): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, STAFF_ACCOUNTS_COLLECTION, accountId));
    batch.delete(doc(db, STAFF_DIRECTORY_COLLECTION, accountId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${STAFF_ACCOUNTS_COLLECTION}/${accountId}`);
  }
}

function mapMessageDoc(d: { id: string; data: () => Record<string, unknown> }): {
  msg: StaffMessage;
  sortMs: number;
} {
  const raw = d.data();
  let createdAtText = 'Just now';
  let sortMs = Date.now();
  if (raw.createdAt instanceof Timestamp) {
    const date = raw.createdAt.toDate();
    sortMs = date.getTime();
    createdAtText = date.toLocaleString('en-GB', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  }
  return {
    msg: {
      id: d.id,
      fromEmail: String(raw.fromEmail || ''),
      fromName: String(raw.fromName || ''),
      toEmail: String(raw.toEmail || ''),
      toName: String(raw.toName || ''),
      subject: String(raw.subject || ''),
      body: String(raw.body || ''),
      readByRecipient: Boolean(raw.readByRecipient),
      starred: Boolean(raw.starred),
      createdAtText,
    },
    sortMs,
  };
}

export async function loadMyStaffMessages(
  mailboxEmail: string,
  isAdminUser: boolean
): Promise<StaffMessage[]> {
  try {
    if (isAdminUser) {
      const adminSnap = await getDocs(
        query(collection(db, STAFF_MESSAGES_COLLECTION), orderBy('createdAt', 'desc'), limit(60))
      );
      return adminSnap.docs.map((d) => mapMessageDoc(d).msg);
    }

    const [inboxSnap, sentSnap] = await Promise.all([
      getDocs(
        query(
          collection(db, STAFF_MESSAGES_COLLECTION),
          where('toEmail', '==', mailboxEmail),
          limit(40)
        )
      ),
      getDocs(
        query(
          collection(db, STAFF_MESSAGES_COLLECTION),
          where('fromEmail', '==', mailboxEmail),
          limit(40)
        )
      ),
    ]);

    const dedup = new Map<string, { msg: StaffMessage; sortMs: number }>();
    [...inboxSnap.docs, ...sentSnap.docs].forEach((d) => {
      dedup.set(d.id, mapMessageDoc(d));
    });

    return Array.from(dedup.values())
      .sort((a, b) => b.sortMs - a.sortMs)
      .map((entry) => entry.msg);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, STAFF_MESSAGES_COLLECTION);
  }
}

export async function sendStaffMessage(input: {
  fromEmail: string;
  fromName: string;
  toEmail: string;
  toName: string;
  subject: string;
  body: string;
  senderUid: string;
}): Promise<void> {
  const id = `mail_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const path = `${STAFF_MESSAGES_COLLECTION}/${id}`;
  try {
    await setDoc(doc(db, STAFF_MESSAGES_COLLECTION, id), {
      fromEmail: input.fromEmail.trim().toLowerCase().slice(0, 120),
      fromName: input.fromName.trim().slice(0, 120),
      toEmail: input.toEmail.trim().toLowerCase().slice(0, 120),
      toName: input.toName.trim().slice(0, 120),
      subject: input.subject.trim().slice(0, 200),
      body: input.body.trim().slice(0, 4000),
      readByRecipient: false,
      starred: false,
      senderUid: input.senderUid,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function markStaffMessageRead(messageId: string, readByRecipient: boolean): Promise<void> {
  const path = `${STAFF_MESSAGES_COLLECTION}/${messageId}`;
  try {
    await updateDoc(doc(db, STAFF_MESSAGES_COLLECTION, messageId), { readByRecipient });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleStaffMessageStar(messageId: string, starred: boolean): Promise<void> {
  const path = `${STAFF_MESSAGES_COLLECTION}/${messageId}`;
  try {
    await updateDoc(doc(db, STAFF_MESSAGES_COLLECTION, messageId), { starred });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteStaffMessage(messageId: string): Promise<void> {
  const path = `${STAFF_MESSAGES_COLLECTION}/${messageId}`;
  try {
    await deleteDoc(doc(db, STAFF_MESSAGES_COLLECTION, messageId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
