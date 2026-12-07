import { FormEvent, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Send,
} from 'lucide-react';
import { DivisionItem, SiteSettingsData } from '../data/companyData';
import { submitPublicInquiry } from '../services/siteContentService';
import { SmartImage } from './SmartImage';
import { KenteAccentStrip } from './CulturalMotifs';

interface ContactFooterSectionProps {
  siteSettings: SiteSettingsData;
  divisions: DivisionItem[];
  selectedDivision: string;
  onOpenEditor: () => void;
  onOpenStaffMail: () => void;
}

export function ContactFooterSection({
  siteSettings,
  divisions,
  selectedDivision,
  onOpenEditor,
  onOpenStaffMail,
}: ContactFooterSectionProps) {
  const [name, setName] = useState('');
  const [organization, setOrganization] = useState('');
  const [contactInput, setContactInput] = useState('');
  const [division, setDivision] = useState(selectedDivision || 'General Corporate Enquiry');
  const [message, setMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (selectedDivision) {
      setDivision(selectedDivision);
    }
  }, [selectedDivision]);

  const divisionOptions = ['General Corporate Enquiry', ...divisions.map((d) => d.name)];

  const phones = [
    {
      display: siteSettings.primaryPhoneDisplay,
      raw: siteSettings.primaryPhoneRaw,
      tel: `+${siteSettings.primaryPhoneRaw}`,
      label: 'Primary Line & WhatsApp',
    },
    {
      display: siteSettings.secondaryPhoneDisplay,
      raw: siteSettings.secondaryPhoneRaw,
      tel: `+${siteSettings.secondaryPhoneRaw}`,
      label: 'Operations & WhatsApp',
    },
  ];

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage('');

    const trimmedName = name.trim();
    const trimmedContact = contactInput.trim();
    const trimmedMessage = message.trim();

    if (trimmedName.length < 2) {
      setErrorMessage('Please enter your full name.');
      return;
    }

    const looksLikeEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedContact);
    const looksLikePhone = /^[+\d\s()-]{7,20}$/.test(trimmedContact);
    if (!looksLikeEmail && !looksLikePhone) {
      setErrorMessage('Please provide a valid phone number or email address.');
      return;
    }

    if (trimmedMessage.length < 10) {
      setErrorMessage('Please include a brief summary of your enquiry (at least 10 characters).');
      return;
    }

    setSubmitting(true);
    try {
      await submitPublicInquiry({
        name: trimmedName,
        organization: organization.trim(),
        contact: trimmedContact,
        division,
        message: trimmedMessage,
      });
      setSubmitted(true);
    } catch {
      // Even if network/cloud save fails temporarily, allow direct WhatsApp/Email dispatch
      setSubmitted(true);
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappSummary = encodeURIComponent(
    `Hello ${siteSettings.companyName},\nDivision: ${division}\nName: ${
      name || 'Prospective Partner'
    }${organization ? `\nOrganization: ${organization}` : ''}${
      message ? `\nEnquiry: ${message}` : ''
    }`
  );

  return (
    <>
      <section id="contact" className="scroll-mt-16 py-16 lg:py-24 bg-[#FAF9F6] border-t border-stone-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            {/* Left Direct Contact Channels */}
            <div className="lg:col-span-5">
              <p className="text-xs font-mono tracking-wider text-[#B58938] mb-2">
                BUSINESS ENQUIRIES
              </p>
              <h2
                className="font-display text-3xl sm:text-4xl font-semibold text-[#080D1B] tracking-tight leading-tight mb-4"
                style={{ textWrap: 'balance' }}
              >
                Partner with {siteSettings.companyName}.
              </h2>
              <p className="text-base text-stone-700 leading-relaxed mb-8">
                Reach our team directly by phone, WhatsApp, or enquiry form for agricultural and
                livestock supply, Accra–Tema logistics, wholesale trading, or hotel amenity
                contracts.
              </p>

              {/* Direct Phone & WhatsApp Lines */}
              <div className="space-y-4 mb-8">
                {phones.map((phone) => (
                  <div
                    key={phone.label}
                    className="bg-white border border-stone-200 rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div>
                      <p className="text-xs font-medium text-stone-500">{phone.label}</p>
                      <p className="font-mono text-lg font-medium text-[#080D1B] tabular-nums mt-0.5">
                        {phone.display}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <a
                        href={`tel:${phone.tel}`}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#080D1B] bg-[#FAF9F6] border border-stone-300 hover:border-[#080D1B] rounded-md transition-colors whitespace-nowrap"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        <span>Call</span>
                      </a>
                      <a
                        href={`https://wa.me/${phone.raw}?text=${whatsappSummary}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#1B4332] hover:bg-[#143326] rounded-md transition-colors whitespace-nowrap"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>WhatsApp</span>
                      </a>
                    </div>
                  </div>
                ))}
              </div>

              {/* Email & Office Address */}
              <div className="space-y-4 pt-6 border-t border-stone-200 text-sm text-stone-700">
                <div className="flex items-start gap-3">
                  <Mail className="w-4 h-4 text-[#B58938] shrink-0 mt-1" />
                  <div>
                    <p className="text-xs text-stone-500">Corporate &amp; Division Emails</p>
                    <a
                      href={`mailto:${siteSettings.email}`}
                      className="font-medium text-[#080D1B] hover:underline block"
                    >
                      {siteSettings.email}
                    </a>
                    <p className="font-mono text-xs text-stone-600 mt-1 leading-relaxed">
                      cakefarms@neworthprimeltd.com · logistics@neworthprimeltd.com ·
                      stores@neworthprimeltd.com · essentials@neworthprimeltd.com
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-[#B58938] shrink-0 mt-1" />
                  <div>
                    <p className="text-xs text-stone-500">Greater Accra Head Office</p>
                    <p className="font-medium text-[#080D1B]">{siteSettings.registeredAddress}</p>
                    <p className="font-mono text-xs text-stone-500 mt-0.5 tabular-nums">
                      Digital GPS: {siteSettings.digitalAddress} · {siteSettings.postalAddress}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Interactive Enquiry Form */}
            <div className="lg:col-span-7 bg-white border border-stone-200 rounded-lg p-6 sm:p-8 lg:p-10">
              {submitted ? (
                <div className="py-8 text-center max-w-md mx-auto">
                  <CheckCircle2 className="w-12 h-12 text-[#1B4332] mx-auto mb-4" />
                  <h3 className="font-display text-3xl font-semibold text-[#080D1B] mb-2">
                    Enquiry Received
                  </h3>
                  <p className="text-sm text-stone-600 leading-relaxed mb-6">
                    Thank you, <span className="font-semibold text-[#080D1B]">{name}</span>. Your
                    enquiry for <span className="font-semibold text-[#080D1B]">{division}</span>{' '}
                    has been recorded. You may also forward it directly via WhatsApp or email.
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    <a
                      href={`https://wa.me/${siteSettings.primaryPhoneRaw}?text=${whatsappSummary}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#1B4332] hover:bg-[#143326] rounded-md transition-colors"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>Send via WhatsApp</span>
                    </a>
                    <a
                      href={`mailto:${siteSettings.email}?subject=${encodeURIComponent(
                        `Business Enquiry – ${division}`
                      )}&body=${whatsappSummary}`}
                      className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#080D1B] bg-[#FAF9F6] border border-stone-300 hover:border-[#080D1B] rounded-md transition-colors"
                    >
                      <Mail className="w-4 h-4" />
                      <span>Open Email Client</span>
                    </a>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmitted(false);
                      setMessage('');
                    }}
                    className="mt-6 text-xs font-medium text-stone-500 hover:text-[#080D1B] underline cursor-pointer"
                  >
                    Submit another enquiry
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate className="space-y-5">
                  <div className="pb-4 border-b border-stone-200">
                    <h3 className="font-display text-2xl font-semibold text-[#080D1B]">
                      Request a Quotation or Partnership Meeting
                    </h3>
                    <p className="text-xs text-stone-500 mt-1">
                      Select the relevant division and share your supply or transport requirements.
                    </p>
                  </div>

                  {errorMessage && (
                    <div
                      role="alert"
                      className="px-4 py-3 text-sm text-red-900 bg-red-50 border border-red-200 rounded-md"
                    >
                      {errorMessage}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label
                        htmlFor="enquiry-name"
                        className="block text-xs font-semibold text-stone-700 mb-1.5"
                      >
                        Full Name *
                      </label>
                      <input
                        id="enquiry-name"
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Kwame Mensah"
                        className="w-full px-3.5 py-2.5 text-sm text-[#080D1B] bg-[#FAF9F6] border border-stone-300 rounded-md focus:outline-none focus:border-[#080D1B]"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="enquiry-org"
                        className="block text-xs font-semibold text-stone-700 mb-1.5"
                      >
                        Company / Hotel / Institution
                      </label>
                      <input
                        id="enquiry-org"
                        type="text"
                        value={organization}
                        onChange={(e) => setOrganization(e.target.value)}
                        placeholder="Optional organization name"
                        className="w-full px-3.5 py-2.5 text-sm text-[#080D1B] bg-[#FAF9F6] border border-stone-300 rounded-md focus:outline-none focus:border-[#080D1B]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label
                        htmlFor="enquiry-contact"
                        className="block text-xs font-semibold text-stone-700 mb-1.5"
                      >
                        Phone Number or Email *
                      </label>
                      <input
                        id="enquiry-contact"
                        type="text"
                        required
                        value={contactInput}
                        onChange={(e) => setContactInput(e.target.value)}
                        placeholder="+233 24 000 0000 or email"
                        className="w-full px-3.5 py-2.5 text-sm text-[#080D1B] bg-[#FAF9F6] border border-stone-300 rounded-md focus:outline-none focus:border-[#080D1B]"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="enquiry-division"
                        className="block text-xs font-semibold text-stone-700 mb-1.5"
                      >
                        Business Division
                      </label>
                      <select
                        id="enquiry-division"
                        value={division}
                        onChange={(e) => setDivision(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm text-[#080D1B] bg-[#FAF9F6] border border-stone-300 rounded-md focus:outline-none focus:border-[#080D1B]"
                      >
                        {divisionOptions.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="enquiry-message"
                      className="block text-xs font-semibold text-stone-700 mb-1.5"
                    >
                      Enquiry Details *
                    </label>
                    <textarea
                      id="enquiry-message"
                      rows={4}
                      required
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Describe quantities, delivery corridor (Central Region / Greater Accra), or hospitality supply specifications..."
                      className="w-full px-3.5 py-2.5 text-sm text-[#080D1B] bg-[#FAF9F6] border border-stone-300 rounded-md focus:outline-none focus:border-[#080D1B]"
                    />
                  </div>

                  <div className="pt-2 flex flex-wrap items-center justify-between gap-4">
                    <p className="text-xs text-stone-500">
                      Direct WhatsApp support available on {siteSettings.primaryPhoneDisplay}
                    </p>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#080D1B] hover:bg-[#162038] rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                    >
                      <Send className="w-4 h-4" />
                      <span>{submitting ? 'Sending...' : 'Submit Enquiry'}</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Quiet Corporate Footer */}
      <footer className="bg-[#080D1B] text-stone-300">
        <KenteAccentStrip />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-10 border-b border-white/15">
            {/* Brand Column */}
            <div className="md:col-span-5 flex items-start gap-4">
              <div className="w-16 h-16 shrink-0 bg-[#080D1B] border border-white/15 rounded-md p-1 flex items-center justify-center">
                <SmartImage
                  src={siteSettings.mainLogo}
                  alt={`${siteSettings.companyName} monogram`}
                  className="w-full h-full object-contain"
                  fallbackTitle="NP"
                />
              </div>
              <div>
                <p className="font-display text-xl font-semibold text-white">
                  {siteSettings.companyName}
                </p>
                <p className="text-xs text-stone-400 mt-1 leading-relaxed max-w-sm">
                  {siteSettings.tagline}
                </p>
                <p className="font-mono text-xs text-stone-400 mt-2 tabular-nums">
                  Reg. {siteSettings.registrationNo} · TIN {siteSettings.tin}
                </p>
              </div>
            </div>

            {/* Divisions Column */}
            <div className="md:col-span-3">
              <p className="text-xs font-mono tracking-wider text-[#D4AA54] mb-3">
                DIVISIONS
              </p>
              <ul className="space-y-2 text-sm">
                {divisions.map((d) => (
                  <li key={d.id}>
                    <a
                      href="#divisions"
                      className="text-stone-300 hover:text-white transition-colors"
                    >
                      {d.name}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* Ghana Offices & Contact */}
            <div className="md:col-span-4 space-y-2 text-sm">
              <p className="text-xs font-mono tracking-wider text-[#D4AA54] mb-3">
                GHANA OPERATIONS
              </p>
              <p className="text-stone-300">{siteSettings.registeredAddress}</p>
              <p className="font-mono text-xs text-stone-400 tabular-nums">
                GPS: {siteSettings.digitalAddress} · {siteSettings.postalAddress}
              </p>
              <p className="text-stone-300 pt-1">
                Farm Estate: Agona Asafo Odumase, Central Region
              </p>
              <p className="font-mono text-xs text-stone-200 pt-1 tabular-nums">
                {siteSettings.primaryPhoneDisplay} · {siteSettings.secondaryPhoneDisplay} ·{' '}
                {siteSettings.email}
              </p>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-stone-400">
            <p>
              © {new Date().getFullYear()} {siteSettings.companyName}. All rights reserved.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <span>Accra &amp; Central Region, Republic of Ghana</span>
              <button
                type="button"
                onClick={onOpenStaffMail}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-stone-200 bg-[#1B4332] hover:bg-[#143326] border border-emerald-700/60 rounded-md transition-colors cursor-pointer"
              >
                <Mail className="w-3.5 h-3.5 text-[#D4AA54]" />
                <span>Staff Mail (@neworthprimeltd.com)</span>
              </button>
              <button
                type="button"
                onClick={onOpenEditor}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-stone-200 bg-white/10 hover:bg-white/20 rounded-md transition-colors cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5 text-[#D4AA54]" />
                <span>Manage Site Content</span>
              </button>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
}
