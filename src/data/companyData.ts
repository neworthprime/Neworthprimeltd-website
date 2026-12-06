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

export const DEFAULT_SITE_SETTINGS: SiteSettingsData = {
  companyName: 'Neworth Prime Limited',
  shortName: 'Neworth Prime Ltd.',
  welcomeGreeting: 'Akwaaba — Welcome to Neworth Prime Limited',
  heroHeadline: 'Building enduring Ghanaian commerce from farm to hospitality.',
  heroSubheadline:
    'Connecting our 20-acre pineapple estate in Agona Asafo Odumase with dependable freight logistics, wholesale general goods, and hotel guest supplies across Greater Accra.',
  heroPhoto: '/src/assets/images/hero_accra_ghana_enterprise_1796527655819.jpg',
  mainLogo: '/assets/aistudio/IMG_20260515_214337_05740d2b.png',
  tagline: 'Diversified business. Sustainable growth. Trusted partnerships.',
  vision:
    'To build a diversified, sustainable and trusted Ghanaian enterprise that creates lasting value through commerce, agriculture, logistics and innovation.',
  mission:
    'To deliver quality products and dependable services, develop sustainable business ventures, build strong partnerships, and create long-term value for our customers, partners, investors and communities.',
  footprintTitle: 'Connecting Central Region harvests to Greater Accra commerce.',
  footprintSummary:
    'Our operating model unites Ghana’s productive heartlands with its primary commercial gateway. From fertile pineapple acreage in Agona Asafo Odumase to port-linked distribution and hospitality supply in Greater Accra, every division reinforces the next.',
  centralRegionTitle: 'Central Region · Agona Asafo Odumase',
  centralRegionSummary:
    'Home to Cake Farms’ founding 20-acre pineapple estate, crop cultivation, and emerging agro-processing activities.',
  greaterAccraTitle: 'Greater Accra · Dansoman & Tema Corridor',
  greaterAccraSummary:
    'Headquarters and operational base for Eulogia Transport & Logistics, Doxa Prime Stores, and Doxa Essentials.',
  registrationNo: 'CS070500426',
  tin: 'C0067102522',
  companyType: 'Private Limited Company',
  incorporatedDate: '7 April 2026',
  registeredIn: 'Accra, Ghana',
  isicCode: 'ISIC 4773 – Other retail sale of new goods in specialized stores',
  registeredAddress: 'House No. 35, Adjatekpor Street, Dansoman Estate, Accra, Ghana',
  digitalAddress: 'GA-480-9368',
  postalAddress: 'P.O. Box MP 297, Mamprobi–Accra GA/R',
  email: 'neworthprime@outlook.com',
  primaryPhoneDisplay: '+233 24 410 0909',
  primaryPhoneRaw: '233244100909',
  secondaryPhoneDisplay: '+233 55 919 4142',
  secondaryPhoneRaw: '233559194142',
  founderName: 'Charles Ambrose Kwadjo Entsuah',
  founderRole: 'Founder & Director',
  founderBio:
    'Founder of Neworth Prime Limited, providing strategic direction across agro-business cultivation in Agona Asafo Odumase and commercial expansion across Greater Accra.',
  secretaryName: 'Tracy Harriet Naa Lamptey Lawson',
  secretaryRole: 'Director & Company Secretary',
  secretaryBio:
    'Oversees corporate governance, regulatory compliance, institutional partnerships, and disciplined operational oversight across all four business divisions.',
  estateAcreageLabel: '20 Acres',
  estateAcreageDesc: 'Founding Pineapple Estate · Agona Asafo Odumase',
  strategicPriorities: [
    'Develop reliable sourcing and distribution channels across Ghana.',
    'Build long-term relationships with hotels, institutions, retailers, and commercial customers.',
    'Use effective sales, inventory, financial, and operational monitoring systems.',
    'Expand agricultural production in Central Region and develop viable agro-processing opportunities.',
    'Grow transport and logistics capacity in line with market demand across Greater Accra and beyond.',
  ],
};

export const DEFAULT_DIVISIONS: DivisionItem[] = [
  {
    id: 'cake-farms',
    order: 1,
    index: '01',
    name: 'Cake Farms',
    shortName: 'Cake Farms',
    sector: 'Pineapple, Crop & Livestock Farming',
    location: 'Agona Asafo Odumase',
    region: 'Central Region, Ghana',
    tagline: 'Cultivating Growth. Processing Value. Delivering Quality.',
    logo: '/assets/aistudio/file_00000000c7dc71fd9afe784b57bf1841_341e5562.png',
    photo: '/src/assets/images/cake_farms_pineapple_agona_1796527657180.jpg',
    photoAlt:
      'Rows of pineapple plants growing in fertile red soil at Cake Farms in Agona Asafo Odumase, Central Region, Ghana',
    summary:
      'Rooted in the fertile agricultural belt of Agona Asafo Odumase in Ghana’s Central Region, Cake Farms began with a 20-acre pineapple farm and leads our crop cultivation, animal and livestock farming, agro-marketing, and value-added agro-processing initiatives.',
    keyMetricLabel: 'Founding Estate & Scope',
    keyMetricValue: '20 Acres Pineapple · Livestock Farming',
    capabilities: [
      'Commercial Sugar Loaf & MD2 pineapple cultivation on our 20-acre Agona Asafo Odumase estate',
      'Integrated animal and livestock farming supporting protein supply and mixed-farm sustainability',
      'Crop production and direct farm-to-market agro-marketing across Central and Greater Accra regions',
      'Development of value-added agro-processing pipelines and community agricultural partnerships',
    ],
  },
  {
    id: 'eulogia-logistics',
    order: 2,
    index: '02',
    name: 'Eulogia Transport & Logistics',
    shortName: 'Eulogia Logistics',
    sector: 'Transport & Freight Logistics',
    location: 'Accra & Tema Corridor',
    region: 'Greater Accra, Ghana',
    tagline: 'Moving Goods. Connecting People. Delivering Trust.',
    logo: '/assets/aistudio/file_000000004f3071fd872e6a850a56f26f_3addc334.png',
    photo: '/src/assets/images/eulogia_logistics_tema_corridor_1796527657772.jpg',
    photoAlt:
      'Commercial cargo truck operating along the Accra-Tema motorway near Tema Port in Greater Accra, Ghana',
    summary:
      'Operating from Greater Accra across Ghana’s primary commercial highways and port gateways, Eulogia Transport & Logistics provides dependable road freight, port-to-warehouse clearance support, and scheduled B2B distribution.',
    keyMetricLabel: 'Corridor Coverage',
    keyMetricValue: 'Greater Accra · Tema · Regional',
    capabilities: [
      'Dedicated road haulage linking Tema Harbour, Accra commercial hubs, and regional markets',
      'Reliable agricultural produce transport connecting Central Region farms to Greater Accra buyers',
      'Freight forwarding coordination and commercial delivery scheduling with disciplined tracking',
      'Tailored fleet logistics for wholesalers, retail chains, and hospitality partners',
    ],
  },
  {
    id: 'doxa-prime-stores',
    order: 3,
    index: '03',
    name: 'Doxa Prime Stores',
    shortName: 'Doxa Prime Stores',
    sector: 'Importation & General Goods Trading',
    location: 'Dansoman & Greater Accra',
    region: 'Greater Accra, Ghana',
    tagline: 'Wholesale & Retail of General Goods.',
    logo: '/assets/aistudio/IMG-20261112-WA0000_9247ebf6.jpg',
    photo: '/src/assets/images/doxa_prime_stores_accra_1796527656946.jpg',
    photoAlt:
      'Organized wholesale and retail merchandise showroom of Doxa Prime Stores in Accra, Ghana',
    summary:
      'Anchored in Greater Accra, Doxa Prime Stores manages strategic importation, wholesale distribution, and retail supply of essential general merchandise and fast-moving consumer products for businesses and households.',
    keyMetricLabel: 'Trade Scope',
    keyMetricValue: 'Wholesale · Retail · B2B Supply',
    capabilities: [
      'Direct importation and sourcing of high-demand general merchandise and consumer essentials',
      'Wholesale distribution programs for retail traders, institutions, and corporate buyers in Greater Accra',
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
    location: 'Accra Hospitality Belt',
    region: 'Greater Accra, Ghana',
    tagline: 'Quality Essentials. Better Living.',
    logo: '/assets/aistudio/file_00000000337471f89d9de2c1aabfa501_f2c68798.png',
    photo: '/src/assets/images/doxa_essentials_hotel_amenities_1796527656986.jpg',
    photoAlt:
      'Boutique Ghanaian hotel bathroom featuring folded crisp towels and guest amenities from Doxa Essentials',
    summary:
      'Serving hotels, resorts, serviced apartments, and institutions across Greater Accra and beyond, Doxa Essentials supplies curated hotel guest amenities, bathroom consumables, and disposable hospitality essentials.',
    keyMetricLabel: 'Clientele Focus',
    keyMetricValue: 'Hotels · Resorts · Institutions',
    capabilities: [
      'Complete room and bath guest amenity kits including soaps, lotions, dental kits, and dispensers',
      'Institutional hospitality consumables, paper products, and disposable guest-room essentials',
      'Consistent bulk fulfillment schedules tailored to boutique hotels and executive residences in Accra',
      'Quality-assured home, bathroom, and guest-care items elevating Ghanaian hospitality standards',
    ],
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
      'Pursuing measured expansion from our 20-acre Central Region estate to Greater Accra trade hubs.',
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
    label: 'Accra Black Star Square Vista',
    url: '/src/assets/images/hero_accra_ghana_enterprise_1796527655819.jpg',
  },
  {
    label: 'Cake Farms Pineapple Plantation (Agona Asafo Odumase)',
    url: '/src/assets/images/cake_farms_pineapple_agona_1796527657180.jpg',
  },
  {
    label: 'Eulogia Logistics Accra–Tema Corridor',
    url: '/src/assets/images/eulogia_logistics_tema_corridor_1796527657772.jpg',
  },
  {
    label: 'Doxa Prime Stores Wholesale Showroom',
    url: '/src/assets/images/doxa_prime_stores_accra_1796527656946.jpg',
  },
  {
    label: 'Doxa Essentials Hotel Suite Amenities',
    url: '/src/assets/images/doxa_essentials_hotel_amenities_1796527656986.jpg',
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
