// Universal postal code validation by country

// Country-specific postal code patterns
const POSTAL_CODE_PATTERNS: Record<string, RegExp> = {
  US: /^\d{5}(-\d{4})?$/, // ZIP or ZIP+4
  CA: /^[A-Za-z]\d[A-Za-z] ?\d[A-Za-z]\d$/, // Canadian postal code
  GB: /^[A-Za-z]{1,2}\d[A-Za-z\d]? ?\d[A-Za-z]{2}$/, // UK postcode
  AU: /^\d{4}$/, // Australian postcode
  NZ: /^\d{4}$/, // New Zealand postcode
  DE: /^\d{5}$/, // German postcode
  FR: /^\d{5}$/, // French postcode
  IT: /^\d{5}$/, // Italian postcode
  ES: /^\d{5}$/, // Spanish postcode
  NL: /^\d{4} ?[A-Za-z]{2}$/, // Dutch postcode
  BE: /^\d{4}$/, // Belgian postcode
  CH: /^\d{4}$/, // Swiss postcode
  AT: /^\d{4}$/, // Austrian postcode
  DK: /^\d{4}$/, // Danish postcode
  SE: /^\d{3} ?\d{2}$/, // Swedish postcode
  NO: /^\d{4}$/, // Norwegian postcode
  FI: /^\d{5}$/, // Finnish postcode
  IN: /^\d{6}$/, // Indian PIN code
  JP: /^\d{3}-?\d{4}$/, // Japanese postcode
  KR: /^\d{5}$/, // South Korean postcode
  CN: /^\d{6}$/, // Chinese postcode
  BR: /^\d{5}-?\d{3}$/, // Brazilian CEP
  MX: /^\d{5}$/, // Mexican postcode
  ZA: /^\d{4}$/, // South African postcode
  NG: /^\d{6}$/, // Nigerian postcode
  RU: /^\d{6}$/, // Russian postcode
  PL: /^\d{2}-\d{3}$/, // Polish postcode
  IE: /^[A-Za-z]\d{2} ?[A-Za-z\d]{4}$/, // Irish Eircode
};

// Universal fallback pattern for unknown countries
const UNIVERSAL_POSTAL_PATTERN = /^[A-Za-z0-9][A-Za-z0-9 \-]{1,10}$/;

/**
 * Validates postal code based on country
 */
export function validatePostalCode(code: string, country: string): boolean {
  if (!code || !country) {
    return false;
  }

  const trimmedCode = code.trim();
  if (trimmedCode.length === 0) {
    return false;
  }

  const countryCode = country.toUpperCase();
  const pattern = POSTAL_CODE_PATTERNS[countryCode];
  
  if (pattern) {
    return pattern.test(trimmedCode);
  }

  return UNIVERSAL_POSTAL_PATTERN.test(trimmedCode);
}

/**
 * Get postal code format hint for a country
 */
export function getPostalCodeFormat(country: string): string {
  const countryCode = country.toUpperCase();
  
  const formats: Record<string, string> = {
    US: '12345 or 12345-6789',
    CA: 'A1A 1A1',
    GB: 'SW1A 1AA',
    AU: '1234',
    DE: '12345',
    FR: '12345',
    NL: '1234 AB',
    SE: '123 45',
    IN: '123456',
    JP: '123-4567',
    BR: '12345-678',
    PL: '12-345',
    IE: 'A12 B3C4'
  };

  return formats[countryCode] || 'Alphanumeric, 2-10 characters';
}

