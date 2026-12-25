export interface DivisionItem {
  id: string;
  order: number;
  index: string;
  name: string;
  shortName: string;
  sector: string;
  location: string;
  region: string;
  tagline: string;
  logo: string;
  photo: string;
  photoAlt: string;
  summary: string;
  keyMetricLabel: string;
  keyMetricValue: string;
  capabilities: string[];
}

export interface SiteSettingsData {
  companyName: string;
  shortName: string;
  welcomeGreeting: string;
  heroHeadline: string;
  heroSubheadline: string;
  heroPhoto: string;
  mainLogo: string;
  tagline: string;
  vision: string;
  mission: string;
  footprintTitle: string;
  footprintSummary: string;
  centralRegionTitle: string;
  centralRegionSummary: string;
  greaterAccraTitle: string;
  greaterAccraSummary: string;
  registrationNo: string;
  tin: string;
  companyType: string;
  incorporatedDate: string;
  registeredIn: string;
  isicCode: string;
  registeredAddress: string;
  digitalAddress: string;
  postalAddress: string;
  email: string;
  primaryPhoneDisplay: string;
  primaryPhoneRaw: string;
  secondaryPhoneDisplay: string;
  secondaryPhoneRaw: string;
  founderName: string;
  founderRole: string;
  founderBio: string;
  secretaryName: string;
  secretaryRole: string;
  secretaryBio: string;
  estateAcreageLabel: string;
  estateAcreageDesc: string;
  strategicPriorities: string[];
}

export interface InquiryRecord {
  id: string;
  name: string;
  organization: string;
  contact: string;
  division: string;
  message: string;
  status: 'new' | 'reviewed' | 'archived';
  createdAtText?: string;
}

export interface FarmActivityPost {
  id: string;
  title: string;
  category:
    | 'Pineapple Cultivation'
    | 'Livestock & Animal Care'
    | 'Harvest & Processing'
    | 'General Farm Update';
  activityDate: string;
  location: string;
  caption: string;
  photoUrl: string;
  sortOrder: number;
  updatedAtText?: string;
}

export interface StaffDirectoryEntry {
  id: string;
  handle: string;
  email: string;
  displayName: string;
  title: string;
  division: string;
  active: boolean;
}

export interface StaffAccount extends StaffDirectoryEntry {
  hasPassword?: boolean;
}

export interface StaffAccountWritePayload extends StaffDirectoryEntry {
  password?: string;
}

export interface StaffMessage {
  id: string;
  fromEmail: string;
  fromName: string;
  toEmail: string;
  toName: string;
  subject: string;
  body: string;
  readByRecipient: boolean;
  starred: boolean;
  createdAtText?: string;
}

export function isSafeAssetUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isSafePhotoOrAssetUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('data:image/jpeg;base64,') || trimmed.startsWith('data:image/png;base64,') || trimmed.startsWith('data:image/webp;base64,')) {
    return trimmed.length <= 350000;
  }
  return isSafeAssetUrl(trimmed);
}

export const STAFF_DOMAIN = 'neworthprimeltd.com';
export const ADMIN_USERNAME = 'admin@neworthprimeltd.com';

export interface DesignationPreset {
  designation: string;
  defaultHandle: string;
  division: string;
}

export const DESIGNATION_PRESETS: DesignationPreset[] = [
  { designation: 'Founder & Chief Operations Director', defaultHandle: 'founder', division: 'Executive Office' },
  { designation: 'Managing Director', defaultHandle: 'md', division: 'Executive Office' },
  {
    designation: 'Director & Company Secretary',
    defaultHandle: 'secretary',
    division: 'Corporate Governance & Legal',
  },
  {
    designation: 'General Operations Manager',
    defaultHandle: 'operations',
    division: 'Headquarters · Dansoman',
  },
  {
    designation: 'Finance & Accounts Officer',
    defaultHandle: 'accounts',
    division: 'Finance & Administration',
  },
  {
    designation: 'Human Resources & Admin Officer',
    defaultHandle: 'hr',
    division: 'Finance & Administration',
  },
  { designation: 'Farm Estate Manager', defaultHandle: 'farm.manager', division: 'Cake Farms' },
  {
    designation: 'Livestock & Poultry Supervisor',
    defaultHandle: 'livestock',
    division: 'Cake Farms',
  },
  {
    designation: 'Agro-Processing & Marketing Lead',
    defaultHandle: 'agromarketing',
    division: 'Cake Farms',
  },
  {
    designation: 'Transport & Fleet Coordinator',
    defaultHandle: 'fleet',
    division: 'Eulogia Transport & Logistics',
  },
  {
    designation: 'Freight Forwarding Officer',
    defaultHandle: 'freight',
    division: 'Eulogia Transport & Logistics',
  },
  {
    designation: 'Procurement & Wholesale Manager',
    defaultHandle: 'procurement',
    division: 'Doxa Prime Stores',
  },
  {
    designation: 'Retail Store Supervisor',
    defaultHandle: 'retail',
    division: 'Doxa Prime Stores',
  },
  {
    designation: 'Hospitality Supply Coordinator',
    defaultHandle: 'hospitality',
    division: 'Doxa Essentials',
  },
];

const LEGACY_IMAGE_UPGRADE_MAP: Record<string, string> = {
  '/src/assets/images/hero_accra_ghana_enterprise_1796527655819.jpg':
    '/assets/aistudio/FB_IMG_1796800480348_d4a5ab38.jpg',
  '/src/assets/images/real_accra_blackstar_daylight_1796623838099.jpg':
    '/assets/aistudio/FB_IMG_1796800480348_d4a5ab38.jpg',
  '/src/assets/images/cake_farms_pineapple_agona_1796527657180.jpg':
    '/src/assets/images/real_cake_farms_agona_livestock_1796623839300.jpg',
  '/src/assets/images/modern_farms_drip_irrigation_1796624962074.jpg':
    '/src/assets/images/cake_farms_pineapple_beautified_1798210213705.jpg',
  '/src/assets/images/ghana_large_pineapple_plantation_1796700723290.jpg':
    '/src/assets/images/cake_farms_pineapple_beautified_1798210213705.jpg',
  '/src/assets/images/eulogia_logistics_tema_corridor_1796527657772.jpg':
    '/src/assets/images/eulogia_container_small_logo_1796670842770.jpg',
  '/src/assets/images/real_eulogia_tema_freight_1796623840169.jpg':
    '/src/assets/images/eulogia_container_small_logo_1796670842770.jpg',
  '/src/assets/images/eulogia_logistics_truck_1796670406940.jpg':
    '/src/assets/images/eulogia_container_small_logo_1796670842770.jpg',
  '/src/assets/images/eulogia_container_truck_1796670642138.jpg':
    '/src/assets/images/eulogia_container_small_logo_1796670842770.jpg',
  '/src/assets/images/doxa_prime_stores_accra_1796527656946.jpg':
    '/src/assets/images/doxa_prime_warehouse_logo_1796671445096.jpg',
  '/src/assets/images/real_doxa_prime_wholesale_1796623840453.jpg':
    '/src/assets/images/doxa_prime_warehouse_logo_1796671445096.jpg',
  '/src/assets/images/doxa_essentials_hotel_amenities_1796527656986.jpg':
    '/src/assets/images/natural_doxa_essentials_hospitality_1797056587371.jpg',
  '/src/assets/images/real_doxa_essentials_hospitality_1796623840385.jpg':
    '/src/assets/images/natural_doxa_essentials_hospitality_1797056587371.jpg',
  '/src/assets/images/modern_farming_mechanized_tractor_1796625145297.jpg':
    '/src/assets/images/natural_agona_tractor_tillage_1797056586313.jpg',
  '/src/assets/images/modern_farming_greenhouse_nursery_1796625143602.jpg':
    '/src/assets/images/natural_agona_nursery_shed_1797056587453.jpg',
  '/src/assets/images/modern_farming_poultry_automation_1796625145374.jpg':
    '/src/assets/images/natural_agona_poultry_house_1797056588001.jpg',
  '/src/assets/images/modern_farms_livestock_housing_1796624962831.jpg':
    '/src/assets/images/natural_agona_slatted_goats_1797056588518.jpg',
  '/src/assets/images/modern_farms_packhouse_grading_1796624964034.jpg':
    '/src/assets/images/natural_agona_packhouse_grading_1797056589288.jpg',
};

export function upgradeLegacyPhotoPath(url: string): string {
  const trimmed = url.trim();
  return LEGACY_IMAGE_UPGRADE_MAP[trimmed] || trimmed;
}

export const DEFAULT_SITE_SETTINGS: SiteSettingsData = {
  companyName: 'Neworth Prime Limited',
  shortName: 'Neworth Prime Ltd.',
  welcomeGreeting: 'Akwaaba — Welcome to Neworth Prime Limited',
  heroHeadline: 'Building enduring Ghanaian commerce from farm to export & hospitality.',
  heroSubheadline:
    'Connecting our expansive pineapple and diversified crop production, out-grower network, bio-secure livestock, agro-processing, and agro-marketing across Ghana with dependable nationwide freight logistics, wholesale trading, hospitality supplies, and exportation.',
  heroPhoto: '/assets/aistudio/FB_IMG_1796800480348_d4a5ab38.jpg',
  mainLogo: '/assets/aistudio/IMG_20260515_214337_05740d2b.png',
  tagline: 'Diversified business. Sustainable growth. Trusted partnerships.',
  vision:
    'To build a diversified, sustainable and trusted Ghanaian enterprise that creates lasting value through commerce, agriculture, logistics and innovation.',
  mission:
    'To deliver quality products and dependable services, develop sustainable business ventures, build strong partnerships, and create long-term value for our customers, partners, investors and communities.',
  footprintTitle: 'Connecting nationwide Ghanaian farm harvests to national commerce & export.',
  footprintSummary:
    'Operating across all regions of Ghana, our integrated model links productive agricultural belts with nationwide trade, logistics, and export corridors. From multi-site pineapple and diversified crop production, out-grower partnerships, livestock housing, agro-processing, and agro-marketing to nationwide haulage, wholesale supply, hospitality distribution, and exportation, every division reinforces the next.',
  centralRegionTitle: 'Nationwide Agricultural Operations',
  centralRegionSummary:
    'Cake Farms operates multi-location pineapple and diversified crop production, out-grower networks, solar irrigation, livestock units, agro-processing, and agro-marketing across Ghana.',
  greaterAccraTitle: 'Nationwide Logistics, Trade & Export Network',
  greaterAccraSummary:
    'Headquartered in Accra and operating nationwide across Ghana, uniting Eulogia Transport & Logistics, Doxa Prime Stores, Doxa Essentials, and port-to-market export dispatch.',
  registrationNo: 'CS070500426',
  tin: 'C0067102522',
  companyType: 'Private Limited Company',
  incorporatedDate: '7 April 2026',
  registeredIn: 'Accra, Ghana',
  isicCode: 'ISIC 4773 – Other retail sale of new goods in specialized stores',
  registeredAddress: 'House No. 35, Adjatekpor Street, Dansoman Estate, Accra, Ghana',
  digitalAddress: 'GA-480-9368',
  postalAddress: 'P.O. Box MP 297, Mamprobi–Accra GA/R',
  email: 'info@neworthprimeltd.com',
  primaryPhoneDisplay: '+233 24 410 0909',
  primaryPhoneRaw: '233244100909',
  secondaryPhoneDisplay: '+233 55 919 4142',
  secondaryPhoneRaw: '233559194142',
  founderName: 'Charles Ambrose Kwadjo Entsuah',
  founderRole: 'Founder & Chief Operations Director',
  founderBio:
    'Founder & Chief Operations Director of Neworth Prime Limited, providing strategic direction across modernized pineapple and diversified crop production, out-grower farming, agro-processing, agro-marketing, livestock, logistics, trading, and exportation.',
  secretaryName: 'Tracy Harriet Naa Lamptey Lawson',
  secretaryRole: 'Director & Company Secretary',
  secretaryBio:
    'Oversees corporate governance, regulatory compliance, institutional partnerships, and disciplined operational oversight across all four business divisions.',
  estateAcreageLabel: 'Large-Scale Farms',
  estateAcreageDesc:
    'Multi-Site Crop Production, Out-Growing, Livestock, Agro-Processing & Marketing',
  strategicPriorities: [
    'Develop reliable sourcing, agro-marketing, and distribution channels across Ghana and export markets.',
    'Build long-term relationships with hotels, institutions, retailers, out-growers, and commercial customers.',
    'Use effective sales, inventory, financial, and operational monitoring systems.',
    'Scale pineapple and diversified crop production, out-grower partnerships, bio-secure livestock housing, and agro-processing across our farm locations.',
    'Grow nationwide transport, logistics, and exportation capacity in line with market demand across Ghana and international corridors.',
  ],
};

export const DEFAULT_DIVISIONS: DivisionItem[] = [
  {
    id: 'cake-farms',
    order: 1,
    index: '01',
    name: 'Cake Farms',
    shortName: 'Cake Farms',
    sector: 'Crop Production, Out-Growing, Livestock, Agro-Processing & Marketing',
    location: 'Nationwide Farm Operations',
    region: 'Across Ghana',
    tagline: 'Cultivating Growth. Processing Value. Delivering Quality.',
    logo: '/assets/aistudio/file_00000000c7dc71fd9afe784b57bf1841_341e5562.png',
    photo: '/src/assets/images/cake_farms_pineapple_beautified_1798210213705.jpg',
    photoAlt:
      'Expansive commercial pineapple farm in Ghana showing long uniform rows of young pineapple plants across reddish-brown soil beneath sunlit clouds',
    summary:
      'Operating across fertile agricultural belts nationwide in Ghana, Cake Farms integrates expansive pineapple and diversified crop production across multiple farm locations with an active out-grower farming network, bio-secure livestock housing, value-added agro-processing, agro-marketing, and export-ready sourcing.',
    keyMetricLabel: 'Modernized Estate & Scope',
    keyMetricValue: 'Crop Production · Out-Growing · Agro-Processing & Marketing',
    capabilities: [
      'Solar-pumped drip irrigation and mulching for Sugar Loaf & MD2 pineapple plus diversified crop production',
      'Structured out-grower farming schemes providing agronomy support and assured harvest offtake',
      'Ventilated bio-secure livestock housing alongside value-added agro-processing and packhouse grading',
      'Dedicated agro-marketing and export-grade produce consolidation with Eulogia Logistics traceability',
    ],
  },
  {
    id: 'eulogia-logistics',
    order: 2,
    index: '02',
    name: 'Eulogia Transport & Logistics',
    shortName: 'Eulogia Logistics',
    sector: 'Transport, Freight Logistics & Export Dispatch',
    location: 'Nationwide & Port Corridors',
    region: 'Across Ghana',
    tagline: 'Moving Goods. Connecting People. Delivering Trust.',
    logo: '/assets/aistudio/file_000000004f3071fd872e6a850a56f26f_3addc334.png',
    photo: '/src/assets/images/eulogia_container_small_logo_1796670842770.jpg',
    photoAlt:
      'Commercial box truck hauling cargo along a Ghanaian highway freight corridor near harbour cranes',
    summary:
      'Operating nationwide across Ghana’s commercial highways, inland trade routes, and port gateways, Eulogia Transport & Logistics provides dependable road freight, port-to-warehouse clearance support, export haulage, and scheduled B2B distribution.',
    keyMetricLabel: 'Corridor Coverage',
    keyMetricValue: 'Nationwide · Ports · Export Gateways',
    capabilities: [
      'Dedicated road haulage linking national export terminals, regional capitals, and commercial hubs across Ghana',
      'Reliable crop, livestock, and processed-produce transport connecting farm estates nationwide to domestic and export buyers',
      'Freight forwarding, exportation coordination, and commercial delivery scheduling with disciplined tracking',
      'Tailored fleet logistics for wholesalers, retail chains, exporters, and hospitality partners',
    ],
  },
  {
    id: 'doxa-prime-stores',
    order: 3,
    index: '03',
    name: 'Doxa Prime Stores',
    shortName: 'Doxa Prime Stores',
    sector: 'Importation, Exportation & General Goods Trading',
    location: 'Nationwide Distribution',
    region: 'Across Ghana',
    tagline: 'Wholesale & Retail of General Goods.',
    logo: '/assets/aistudio/IMG-20261112-WA0000_9247ebf6.jpg',
    photo: '/src/assets/images/doxa_prime_warehouse_logo_1796671445096.jpg',
    photoAlt:
      'Wholesale and retail general goods warehouse and shelving of Doxa Prime Stores in Ghana',
    summary:
      'Headquartered in Accra and serving markets nationwide across Ghana, Doxa Prime Stores manages strategic importation, exportation, wholesale distribution, and retail supply of essential general merchandise and commercial commodities for businesses and households.',
    keyMetricLabel: 'Trade Scope',
    keyMetricValue: 'Wholesale · Retail · Import & Export',
    capabilities: [
      'Direct importation, exportation, and sourcing of high-demand general merchandise and commercial commodities',
      'Wholesale distribution and agro-marketing trade programs for retailers, institutions, and corporate buyers',
      'Structured inventory control and consistent product availability across core consumer lines',
      'Responsive B2B procurement partnerships built on transparent pricing and reliable replenishment',
    ],
  },
  {
    id: 'doxa-essentials',
    order: 4,
    index: '04',
    name: 'Doxa Essentials',
    shortName: 'Doxa Essentials',
    sector: 'Hospitality & Hotel Guest Supplies',
    location: 'Nationwide Hospitality Supply',
    region: 'Across Ghana',
    tagline: 'Quality Essentials. Better Living.',
    logo: '/assets/aistudio/file_00000000337471f89d9de2c1aabfa501_f2c68798.png',
    photo: '/src/assets/images/natural_doxa_essentials_hospitality_1797056587371.jpg',
    photoAlt:
      'Daylit hotel suite vanity stocked with folded crisp white cotton towels, plain amber soap dispensers, and guest amenities from Doxa Essentials',
    summary:
      'Serving hotels, resorts, serviced apartments, and institutions nationwide across Ghana, Doxa Essentials supplies curated hotel guest amenities, bathroom consumables, and disposable hospitality essentials.',
    keyMetricLabel: 'Clientele Focus',
    keyMetricValue: 'Hotels · Resorts · Institutions',
    capabilities: [
      'Complete room and bath guest amenity kits including soaps, lotions, dental kits, and dispensers',
      'Institutional hospitality consumables, paper products, and disposable guest-room essentials',
      'Consistent bulk fulfillment schedules tailored to boutique hotels, resorts, and executive residences across Ghana',
      'Quality-assured home, bathroom, and guest-care items elevating Ghanaian hospitality standards',
    ],
  },
];

export const DEFAULT_FARM_ACTIVITIES: FarmActivityPost[] = [
  {
    id: 'agona-pineapple-estate',
    title: 'Solar Drip Irrigation & Mulched Pineapple Cultivation',
    category: 'Pineapple Cultivation',
    activityDate: 'June 2026',
    location: 'Cake Farms · Production Estates',
    caption:
      'Polyethylene moisture-retention mulching paired with solar-pumped drip fertigation laterals across our expansive commercial Sugar Loaf and MD2 pineapple fields for year-round fruiting consistency and reduced water loss.',
    photoUrl: '/src/assets/images/cake_farms_pineapple_beautified_1798210213705.jpg',
    sortOrder: 1,
  },
  {
    id: 'agona-mechanized-tillage',
    title: 'Mechanized Tractor Bed Forming & Field Preparation',
    category: 'Pineapple Cultivation',
    activityDate: 'June 2026',
    location: 'Cake Farms · Production Estates',
    caption:
      'Commercial tractor tillage and precision raised-bed ridging prepare aerated red-loam planting blocks efficiently for high-density pineapple and rotation crop establishment.',
    photoUrl: '/src/assets/images/natural_agona_tractor_tillage_1797056586313.jpg',
    sortOrder: 2,
  },
  {
    id: 'agona-greenhouse-nursery',
    title: 'Protected Screen-House & Seedling Propagation Nursery',
    category: 'General Farm Update',
    activityDate: 'July 2026',
    location: 'Cake Farms · Production Estates',
    caption:
      'Climate-screened propagation tables with overhead micro-misters raise uniform pineapple suckers and vegetable seedlings under active agronomy inspection before field transplanting.',
    photoUrl: '/src/assets/images/natural_agona_nursery_shed_1797056587453.jpg',
    sortOrder: 3,
  },
  {
    id: 'agona-poultry-layers',
    title: 'Automated Commercial Poultry Layer House',
    category: 'Livestock & Animal Care',
    activityDate: 'July 2026',
    location: 'Cake Farms · Livestock Estates',
    caption:
      'High-ventilation open-sided layer housing fitted with suspended automated bell drinkers, galvanized chain-line feeders, and clean daily crate egg collection.',
    photoUrl: '/src/assets/images/natural_agona_poultry_house_1797056588001.jpg',
    sortOrder: 4,
  },
  {
    id: 'agona-zero-grazing-livestock',
    title: 'Zero-Grazing Cattle & Small Ruminant Feedlot Unit',
    category: 'Livestock & Animal Care',
    activityDate: 'July 2026',
    location: 'Cake Farms · Livestock Estates',
    caption:
      'Covered steel-truss zero-grazing stalls feeding West African cattle and goats balanced chopped green fodder and silage along clean concrete feed bunks.',
    photoUrl: '/src/assets/images/modern_farming_livestock_feedlot_1796625145779.jpg',
    sortOrder: 5,
  },
  {
    id: 'agona-livestock-unit',
    title: 'Bio-Secure Slatted Goat & Poultry Housing',
    category: 'Livestock & Animal Care',
    activityDate: 'July 2026',
    location: 'Cake Farms · Livestock Estates',
    caption:
      'Elevated slatted pens and galvanized partitions maintain dry flooring, hygienic manure collection for crop composting, and continuous automated watering.',
    photoUrl: '/src/assets/images/natural_agona_slatted_goats_1797056588518.jpg',
    sortOrder: 6,
  },
  {
    id: 'central-to-accra-dispatch',
    title: 'Solar Packhouse Grading & Digital Batch Weighing',
    category: 'Harvest & Processing',
    activityDate: 'July 2026',
    location: 'Cake Farms Packhouses · Nationwide Dispatch',
    caption:
      'Harvested pineapples undergo crown inspection, digital weight grading on stainless tables, and ventilated Grade-A crate packing powered by off-grid solar inverters prior to Eulogia Logistics nationwide & export dispatch.',
    photoUrl: '/src/assets/images/natural_agona_packhouse_grading_1797056589288.jpg',
    sortOrder: 7,
  },
];

export const DEFAULT_STAFF_ACCOUNTS: StaffAccount[] = [
  {
    id: 'admin-office',
    handle: 'admin',
    email: 'admin@neworthprimeltd.com',
    displayName: 'Neworth Prime Site Administrator',
    title: 'System & Corporate Administrator',
    division: 'Executive Office',
    hasPassword: true,
    active: true,
  },
  {
    id: 'charles-entsuah',
    handle: 'charles.entsuah',
    email: 'charles.entsuah@neworthprimeltd.com',
    displayName: 'Charles Ambrose Kwadjo Entsuah',
    title: 'Founder & Chief Operations Director',
    division: 'Executive Office',
    hasPassword: false,
    active: true,
  },
  {
    id: 'tracy-lawson',
    handle: 'tracy.lawson',
    email: 'tracy.lawson@neworthprimeltd.com',
    displayName: 'Tracy Harriet Naa Lamptey Lawson',
    title: 'Director & Company Secretary',
    division: 'Corporate Governance & Legal',
    hasPassword: false,
    active: true,
  },
  {
    id: 'cake-farms-desk',
    handle: 'cakefarms',
    email: 'cakefarms@neworthprimeltd.com',
    displayName: 'Cake Farms Operations Desk',
    title: 'Farm Operations & Estates Office',
    division: 'Cake Farms',
    hasPassword: false,
    active: true,
  },
  {
    id: 'eulogia-logistics-desk',
    handle: 'logistics',
    email: 'logistics@neworthprimeltd.com',
    displayName: 'Eulogia Freight & Dispatch',
    title: 'Transport Coordination Desk',
    division: 'Eulogia Transport & Logistics',
    hasPassword: false,
    active: true,
  },
  {
    id: 'doxa-stores-desk',
    handle: 'stores',
    email: 'stores@neworthprimeltd.com',
    displayName: 'Doxa Prime Stores Trade Desk',
    title: 'Wholesale & Importation Office',
    division: 'Doxa Prime Stores',
    hasPassword: false,
    active: true,
  },
  {
    id: 'doxa-essentials-desk',
    handle: 'essentials',
    email: 'essentials@neworthprimeltd.com',
    displayName: 'Doxa Essentials Hospitality Desk',
    title: 'Hotel & Institutional Supply Office',
    division: 'Doxa Essentials',
    hasPassword: false,
    active: true,
  },
  {
    id: 'info-desk',
    handle: 'info',
    email: 'info@neworthprimeltd.com',
    displayName: 'Neworth Prime Corporate Desk',
    title: 'General Enquiries & Partnerships',
    division: 'Headquarters · Dansoman',
    hasPassword: false,
    active: true,
  },
];

export const CORE_VALUES = [
  {
    title: 'Integrity',
    description:
      'Conducting every commercial, agricultural, and logistics engagement transparently and ethically.',
  },
  {
    title: 'Reliability',
    description:
      'Delivering on harvest schedules, freight timelines, and wholesale commitments without compromise.',
  },
  {
    title: 'Growth',
    description:
      'Pursuing measured nationwide expansion across our pineapple and crop estates, logistics corridors, and commercial trade hubs in Ghana.',
  },
  {
    title: 'Quality',
    description:
      'Maintaining rigorous product standards across fresh produce, imported merchandise, and hotel amenities.',
  },
  {
    title: 'Innovation',
    description:
      'Adopting modern inventory, agro-processing, and distribution systems for resilient operations.',
  },
  {
    title: 'Accountability',
    description:
      'Practicing disciplined financial administration, corporate governance, and resource stewardship.',
  },
];

export const AVAILABLE_ASSET_PRESETS = [
  {
    label: 'Accra Jubilee House & Grounds Daylight Vista',
    url: '/assets/aistudio/FB_IMG_1796800480348_d4a5ab38.jpg',
  },
  {
    label: 'Cake Farms Commercial Pineapple Plantation',
    url: '/src/assets/images/cake_farms_pineapple_beautified_1798210213705.jpg',
  },
  {
    label: 'Cake Farms Mechanized Tractor Bed Forming',
    url: '/src/assets/images/natural_agona_tractor_tillage_1797056586313.jpg',
  },
  {
    label: 'Cake Farms Screen-House & Seedling Nursery',
    url: '/src/assets/images/natural_agona_nursery_shed_1797056587453.jpg',
  },
  {
    label: 'Cake Farms Automated Commercial Poultry Layer House',
    url: '/src/assets/images/natural_agona_poultry_house_1797056588001.jpg',
  },
  {
    label: 'Cake Farms Zero-Grazing Cattle & Goat Feedlot',
    url: '/src/assets/images/modern_farming_livestock_feedlot_1796625145779.jpg',
  },
  {
    label: 'Cake Farms Bio-Secure Slatted Livestock Housing',
    url: '/src/assets/images/natural_agona_slatted_goats_1797056588518.jpg',
  },
  {
    label: 'Cake Farms Solar Packhouse Grading & Crating',
    url: '/src/assets/images/natural_agona_packhouse_grading_1797056589288.jpg',
  },
  {
    label: 'Eulogia Logistics Accra–Tema Motorway Freight',
    url: '/src/assets/images/eulogia_container_small_logo_1796670842770.jpg',
  },
  {
    label: 'Doxa Prime Stores Wholesale Warehouse Accra',
    url: '/src/assets/images/doxa_prime_warehouse_logo_1796671445096.jpg',
  },
  {
    label: 'Doxa Essentials Accra Hotel Guest Amenities',
    url: '/src/assets/images/natural_doxa_essentials_hospitality_1797056587371.jpg',
  },
  {
    label: 'Neworth Prime Corporate Crest',
    url: '/assets/aistudio/IMG_20260515_214337_05740d2b.png',
  },
  {
    label: 'Cake Farms Logo',
    url: '/assets/aistudio/file_00000000c7dc71fd9afe784b57bf1841_341e5562.png',
  },
  {
    label: 'Eulogia Logistics Logo',
    url: '/assets/aistudio/file_000000004f3071fd872e6a850a56f26f_3addc334.png',
  },
  {
    label: 'Doxa Prime Stores Logo',
    url: '/assets/aistudio/IMG-20261112-WA0000_9247ebf6.jpg',
  },
  {
    label: 'Doxa Essentials Logo',
    url: '/assets/aistudio/file_00000000337471f89d9de2c1aabfa501_f2c68798.png',
  },
];
