# Neworth Prime Limited — Website & Site Builder Script Documentation

## 1. Overview
This project is the official web platform for **Neworth Prime Limited** (Registration No. `CS070500426`, TIN `C0067102522`, Accra, Ghana), covering four operating divisions:

1. **Cake Farms** (`cake-farms`) — Agona Asafo Odumase, Central Region, Ghana  
   20-acre founding pineapple estate, crop cultivation, **animal and livestock farming**, agro-marketing, and agro-processing.
2. **Eulogia Transport & Logistics** (`eulogia-logistics`) — Greater Accra & Tema Corridor  
   Road haulage, freight forwarding coordination, and commercial distribution.
3. **Doxa Prime Stores** (`doxa-prime-stores`) — Dansoman & Greater Accra  
   Importation, wholesale distribution, and retail supply of general merchandise.
4. **Doxa Essentials** (`doxa-essentials`) — Accra Hospitality Belt  
   Hotel guest amenities, bathroom consumables, and institutional hospitality supplies.

---

## 2. Live-Editable CMS Architecture (Firebase Firestore + Auth)
The live React application reads public content from Cloud Firestore (`siteSettings/corporate` and `divisions/*`) and automatically falls back to the baseline dataset in `src/data/companyData.ts` when no cloud override exists yet.

- **Public Reads**: `siteSettings/corporate` (`get`) and `divisions/*` (`get`, `list`).
- **Admin Writes**: Restricted in `firestore.rules` to authenticated, email-verified administrators (`boldambrose@gmail.com` or UIDs registered in `admins/{userId}`).
- **Customer Enquiries**: Public visitors can create documents in `inquiries/{inquiryId}` (`status: "new"`), while reading, updating status, and deleting enquiries are restricted to verified administrators.
- **In-Browser Editor (`src/components/SiteEditorDrawer.tsx`)**: Accessed via **Manage Site Content** in the footer. Supports editing Hero & Identity, adding/editing/removing Divisions, updating Leadership & Contact details, reviewing Customer Enquiries, exporting/importing JSON backups, and generating external Site Builder scripts.

---

## 3. Portable Site Builder Script (`src/utils/siteBuilderExport.ts`)
External site builders (WordPress Custom HTML, Wix Embed, Squarespace Code Block, Webflow Embed, or static hosting) cannot compile TypeScript/React JSX directly and will break relative asset URLs (`/assets/...`).

The built-in generator (`generateSiteBuilderCode`) outputs a self-contained bundle with:
- **Scoped CSS (`.np-root`, `.np-*`)**: Prevents host theme CSS conflicts while reproducing the exact colors (`#080D1B`, `#FAF9F6`, `#B58938`, `#1B4332`), typography (`Cormorant Garamond`, `Plus Jakarta Sans`, `IBM Plex Mono`), Kente weave divider SVGs, Adinkra seal, and responsive mobile/desktop layouts.
- **Absolute Asset Resolution (`resolveAssetUrl`)**: Rewrites relative paths against your configured **Hosted Asset Base URL** so all logos and Ghanaian photography load reliably on external domains.
- **Vanilla JavaScript Controller**:
  - Mobile drawer toggle (`#np-mobile-btn`, `#np-mobile-drawer`)
  - Hero 2x2 mosaic jump buttons (`[data-np-jump]`) that filter and scroll to `#np-divisions`
  - Division filter tabs (`[data-np-filter]`) switching between 2-column grid and single-division spotlight view
  - Division enquiry buttons (`[data-np-enquire]`) pre-selecting the division in `#np-enquiry-form`
  - Client-side form validation and dynamic WhatsApp (`https://wa.me/233244100909`) and Mailto (`info@neworthprimeltd.com`) dispatch links.

### Exporting a Word Document (`.doc`)
Click **Manage Site Content** in the footer, open the **Site Builder Script** tab, verify your **Hosted Asset Base URL**, and click **Download .doc Guide** to generate `Neworth_Prime_Website_Script_Documentation.doc` containing the asset table, installation steps, and the full copy-and-paste script reflecting all live edits.
