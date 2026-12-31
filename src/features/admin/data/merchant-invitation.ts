import flagAe from '@/assets/icons/add-merchant/flag-ae.svg';
import flagGb from '@/assets/icons/add-merchant/flag-gb.svg';
import flagUs from '@/assets/icons/add-merchant/flag-us.svg';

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

export const invitationCountries = [
  { value: 'AE', label: 'United Arab Emirates', short: 'AE', flag: flagAe },
  { value: 'GB', label: 'United Kingdom', short: 'UK', flag: flagGb },
  { value: 'US', label: 'United States', short: 'US', flag: flagUs },
] as const;

export const invitationPlans = [
  { id: 'basic', label: 'Basic', price: '$49.00/mo', features: 8 },
  { id: 'pro', label: 'Pro', price: '$149.00/mo', features: 13 },
  { id: 'premium', label: 'Premium', price: '$299.00/mo', features: 17 },
] as const;
