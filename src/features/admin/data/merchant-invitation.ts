import flagAe from '@/assets/icons/add-merchant/flag-ae.svg';
import flagGb from '@/assets/icons/add-merchant/flag-gb.svg';
import flagUs from '@/assets/icons/add-merchant/flag-us.svg';
import {
  getCountries,
  getCountryCallingCode,
  type CountryCode,
} from 'libphonenumber-js';

/** Options explicitly supplied in the Add Merchant Figma states. */
export const invitationIndustries = [
  'Fashion & Accessories',
  'Beauty & Personal Care',
  'Food & Beverages',
  'Electronics & Gadgets',
  'Home & Lifestyle',
  'Arts, Crafts & Handmade',
  'Health, Fitness & Wellness',
  'Digital Products & Software',
  'Education & Coaching',
  'Creators & Communities',
  'Services & Consulting',
  'Events & Experiences',
  'Nonprofits & Fundraising',
] as const;

const countryNames = new Intl.DisplayNames(['en'], { type: 'region' });
const phoneCountryCodes = getCountries();
const referenceFlags: Partial<Record<CountryCode, string>> = {
  AE: flagAe,
  GB: flagGb,
  US: flagUs,
};
const countryName = (code: string) => countryNames.of(code) ?? code;

/** All ISO countries/territories plus the additional regions supported by the phone library. */
export const invitationCountries = [
  ...phoneCountryCodes,
  'AQ',
  'BV',
  'GS',
  'HM',
  'PN',
  'TF',
  'UM',
]
  .map((code) => ({
    value: code,
    label: countryName(code),
    flag: referenceFlags[code as CountryCode],
    flagEmoji: String.fromCodePoint(
      ...[...code].map((letter) => 127397 + letter.charCodeAt(0)),
    ),
  }))
  .sort((a, b) => a.label.localeCompare(b.label, 'en'));

/** Every country/territory with a numbering plan supported by the existing phone library. */
export const invitationPhoneCountries = phoneCountryCodes
  .map((code) => {
    const name = countryName(code);
    const callingCode = `+${getCountryCallingCode(code)}`;
    const short = code === 'GB' ? 'UK' : code;
    return {
      value: code,
      label: `${name} (${callingCode})`,
      selectedLabel: short,
      searchText: `${name} ${code} ${short} ${callingCode}`,
    };
  })
  .sort((a, b) => a.label.localeCompare(b.label, 'en'));

export const invitationPlans = [
  { id: 'basic', label: 'Basic', price: '$49.00/mo', features: 8 },
  { id: 'pro', label: 'Pro', price: '$149.00/mo', features: 13 },
  { id: 'premium', label: 'Premium', price: '$299.00/mo', features: 17 },
] as const;
