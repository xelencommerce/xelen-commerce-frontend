import { describe, expect, it } from 'vitest';
import { getCountries } from 'libphonenumber-js';
import {
  invitationCountries,
  invitationPhoneCountries,
} from '../data/merchant-invitation';
import {
  merchantBusinessSchema,
  merchantContactSchema,
} from './merchant-invitation';

describe('merchant country coverage', () => {
  it('includes every supported phone region and countries without numbering plans', () => {
    const businessCodes = new Set(
      invitationCountries.map((country) => country.value),
    );
    expect(businessCodes.size).toBe(252);
    expect(invitationCountries).toHaveLength(businessCodes.size);
    for (const code of [
      ...getCountries(),
      'AQ',
      'BV',
      'GS',
      'HM',
      'PN',
      'TF',
      'UM',
    ]) {
      expect(businessCodes.has(code)).toBe(true);
    }
    expect(
      invitationPhoneCountries.map((country) => country.value).sort(),
    ).toEqual(getCountries().sort());
    expect(
      invitationPhoneCountries.find((country) => country.value === 'PK'),
    ).toMatchObject({ label: 'Pakistan (+92)', selectedLabel: 'PK' });
  });

  it('accepts newly selectable countries and validates local phone numbers for their country', () => {
    expect(
      merchantBusinessSchema.safeParse({
        businessName: 'Example',
        industry: 'Electronics & Gadgets',
        country: 'PK',
      }).success,
    ).toBe(true);
    const contact = {
      fullName: 'Example Owner',
      email: 'owner@example.test',
      phoneCountry: 'PK',
      phone: '03001234567',
    };
    expect(merchantContactSchema.safeParse(contact).success).toBe(true);
    expect(
      merchantContactSchema.safeParse({
        ...contact,
        phoneCountry: 'IN',
        phone: '9876543210',
      }).success,
    ).toBe(true);
    expect(
      merchantContactSchema.safeParse({ ...contact, phone: '123' }).success,
    ).toBe(false);
    expect(
      merchantContactSchema.safeParse({ ...contact, phoneCountry: 'AQ' })
        .success,
    ).toBe(false);
    expect(
      merchantBusinessSchema.safeParse({
        businessName: 'Example',
        industry: 'Electronics & Gadgets',
        country: 'ZZ',
      }).success,
    ).toBe(false);
  });
});
