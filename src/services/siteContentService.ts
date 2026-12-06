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
  writeBatch,
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import {
  DEFAULT_DIVISIONS,
  DEFAULT_SITE_SETTINGS,
  DivisionItem,
  InquiryRecord,
  isSafeAssetUrl,
  SiteSettingsData,
} from '../data/companyData';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';

const SETTINGS_COLLECTION = 'siteSettings';
const CORPORATE_DOC_ID = 'corporate';
const DIVISIONS_COLLECTION = 'divisions';
const INQUIRIES_COLLECTION = 'inquiries';
const ADMINS_COLLECTION = 'admins';

export async function checkIsAdminUser(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (user.email === 'boldambrose@gmail.com') return true;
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
      settings = {
        ...DEFAULT_SITE_SETTINGS,
        ...data,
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
          photo: raw.photo && isSafeAssetUrl(raw.photo) ? raw.photo : DEFAULT_SITE_SETTINGS.heroPhoto,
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
