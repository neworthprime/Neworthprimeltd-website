import { ShieldCheck } from 'lucide-react';
import { SiteSettingsData } from '../data/companyData';

interface LeadershipSectionProps {
  siteSettings: SiteSettingsData;
}

export function LeadershipSection({ siteSettings }: LeadershipSectionProps) {
  const leaders = [
    {
      name: siteSettings.founderName,
      role: siteSettings.founderRole,
      bio: siteSettings.founderBio,
    },
    {
      name: siteSettings.secretaryName,
      role: siteSettings.secretaryRole,
      bio: siteSettings.secretaryBio,
    },
  ];

  const corporateRegistryRows = [
    { label: 'Registered Name', value: siteSettings.companyName },
    { label: 'Registration Number', value: siteSettings.registrationNo, mono: true },
    { label: 'Tax Identification (TIN)', value: siteSettings.tin, mono: true },
    { label: 'Company Type', value: siteSettings.companyType },
    {
      label: 'Incorporated',
      value: `${siteSettings.incorporatedDate} · ${siteSettings.registeredIn}`,
    },
    { label: 'Registered Office', value: siteSettings.registeredAddress },
    { label: 'GhanaPost Digital GPS', value: siteSettings.digitalAddress, mono: true },
    { label: 'Postal Address', value: siteSettings.postalAddress },
    { label: 'Industrial Classification', value: siteSettings.isicCode },
  ];

  return (
    <section id="leadership" className="scroll-mt-16 py-16 lg:py-24 bg-[#F2EFE9]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          {/* Left Column: Founder & Corporate Governance */}
          <div className="lg:col-span-6">
            <p className="text-xs font-mono tracking-wider text-[#B58938] mb-2">
              LEADERSHIP &amp; GOVERNANCE
            </p>
            <h2
              className="font-display text-3xl sm:text-4xl font-semibold text-[#080D1B] tracking-tight leading-tight mb-4"
              style={{ textWrap: 'balance' }}
            >
              Guided by accountable Ghanaian stewardship.
            </h2>
            <p className="text-base text-stone-700 leading-relaxed mb-8">
              {siteSettings.companyName} is led by committed directors focused on disciplined
              financial administration, reliable supply chains, and long-term commercial integrity
              across every subsidiary venture.
            </p>

            <div className="space-y-6">
              {leaders.map((leader, idx) => (
                <div
                  key={leader.role}
                  className="bg-white border border-stone-200 rounded-lg p-6"
                >
                  <p className="text-xs font-mono text-[#B58938] mb-1">
                    0{idx + 1} · {leader.role}
                  </p>
                  <h3 className="font-display text-2xl font-semibold text-[#080D1B]">
                    {leader.name}
                  </h3>
                  <p className="text-sm text-stone-700 leading-relaxed mt-3">
                    {leader.bio}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Right Column: Official Ghanaian Corporate Registry */}
          <div className="lg:col-span-6 bg-white border border-stone-200 rounded-lg p-6 sm:p-8">
            <div className="flex items-center gap-2.5 pb-5 border-b border-stone-200">
              <ShieldCheck className="w-5 h-5 text-[#1B4332]" />
              <div>
                <h3 className="font-display text-2xl font-semibold text-[#080D1B]">
                  Registered Corporate Profile
                </h3>
                <p className="text-xs text-stone-500">
                  Verified entity standing in the Republic of Ghana
                </p>
              </div>
            </div>

            <dl className="divide-y divide-stone-200 mt-2">
              {corporateRegistryRows.map((row) => (
                <div
                  key={row.label}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 sm:gap-4"
                >
                  <dt className="text-xs font-medium text-stone-500 shrink-0">
                    {row.label}
                  </dt>
                  <dd
                    className={`text-sm text-[#080D1B] sm:text-right ${
                      row.mono ? 'font-mono tabular-nums font-medium' : 'font-medium'
                    }`}
                  >
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
}
