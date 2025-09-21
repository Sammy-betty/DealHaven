import { describe, it, expect, beforeEach } from 'vitest';
import { 
  validateEmail,
  validatePhone,
  validatePassword,
  validateZipCode,
  validateSSN,
  formatCurrency,
  formatPhone,
  sanitizeInput,
  generateSlug,
  calculateDealCommission,
  calculatePropertyTax,
  calculateMortgagePayment,
  isValidDate,
  parseStringToNumber,
  deepClone,
  debounce,
  throttle,
} from '../validation';

describe('Validation Utils', () => {
  describe('validateEmail', () => {
    it('should validate correct email addresses', () => {
      expect(validateEmail('test@example.com')).toBe(true);
      expect(validateEmail('user.name+tag@domain.co.uk')).toBe(true);
      expect(validateEmail('test123@test-domain.org')).toBe(true);
    });

    it('should reject invalid email addresses', () => {
      expect(validateEmail('invalid-email')).toBe(false);
      expect(validateEmail('test@')).toBe(false);
      expect(validateEmail('@domain.com')).toBe(false);
      expect(validateEmail('test@domain')).toBe(false);
      expect(validateEmail('')).toBe(false);
    });
  });

  describe('validatePhone', () => {
    it('should validate correct phone numbers', () => {
      expect(validatePhone('+1234567890')).toBe(true);
      expect(validatePhone('(555) 123-4567')).toBe(true);
      expect(validatePhone('555-123-4567')).toBe(true);
      expect(validatePhone('555.123.4567')).toBe(true);
      expect(validatePhone('5551234567')).toBe(true);
    });

    it('should reject invalid phone numbers', () => {
      expect(validatePhone('123')).toBe(false);
      expect(validatePhone('abcd123456')).toBe(false);
      expect(validatePhone('')).toBe(false);
      expect(validatePhone('12345')).toBe(false);
    });
  });

  describe('validatePassword', () => {
    it('should validate strong passwords', () => {
      expect(validatePassword('MyStr0ng!Pass')).toBe(true);
      expect(validatePassword('Test123@Pass')).toBe(true);
      expect(validatePassword('Secure#Pass1')).toBe(true);
    });

    it('should reject weak passwords', () => {
      expect(validatePassword('password')).toBe(false); // No uppercase, number, special
      expect(validatePassword('PASSWORD')).toBe(false); // No lowercase, number, special
      expect(validatePassword('Pass123')).toBe(false); // No special character
      expect(validatePassword('Pass@')).toBe(false); // Too short, no number
      expect(validatePassword('')).toBe(false); // Empty
    });
  });

  describe('validateZipCode', () => {
    it('should validate US zip codes', () => {
      expect(validateZipCode('12345')).toBe(true);
      expect(validateZipCode('12345-6789')).toBe(true);
    });

    it('should reject invalid zip codes', () => {
      expect(validateZipCode('1234')).toBe(false);
      expect(validateZipCode('123456')).toBe(false);
      expect(validateZipCode('12345-678')).toBe(false);
      expect(validateZipCode('abcde')).toBe(false);
    });
  });

  describe('validateSSN', () => {
    it('should validate SSN formats', () => {
      expect(validateSSN('123-45-6789')).toBe(true);
      expect(validateSSN('123456789')).toBe(true);
    });

    it('should reject invalid SSN formats', () => {
      expect(validateSSN('123-45-678')).toBe(false);
      expect(validateSSN('12345678')).toBe(false);
      expect(validateSSN('000-00-0000')).toBe(false);
      expect(validateSSN('999-99-9999')).toBe(false);
    });
  });
});

describe('Formatting Utils', () => {
  describe('formatCurrency', () => {
    it('should format currency correctly', () => {
      expect(formatCurrency(1234.56)).toBe('$1,234.56');
      expect(formatCurrency(1000000)).toBe('$1,000,000.00');
      expect(formatCurrency(0)).toBe('$0.00');
      expect(formatCurrency(-500.25)).toBe('-$500.25');
    });

    it('should handle different currency codes', () => {
      expect(formatCurrency(1234.56, 'EUR')).toBe('€1,234.56');
      expect(formatCurrency(1234.56, 'GBP')).toBe('£1,234.56');
    });
  });

  describe('formatPhone', () => {
    it('should format phone numbers correctly', () => {
      expect(formatPhone('1234567890')).toBe('(123) 456-7890');
      expect(formatPhone('555-123-4567')).toBe('(555) 123-4567');
      expect(formatPhone('(555) 123-4567')).toBe('(555) 123-4567');
    });

    it('should handle invalid input gracefully', () => {
      expect(formatPhone('12345')).toBe('12345');
      expect(formatPhone('')).toBe('');
      expect(formatPhone('abc')).toBe('abc');
    });
  });

  describe('sanitizeInput', () => {
    it('should remove dangerous HTML and scripts', () => {
      expect(sanitizeInput('<script>alert("xss")</script>')).toBe('');
      expect(sanitizeInput('<img src="x" onerror="alert(1)">')).toBe('<img src="x">');
      expect(sanitizeInput('Hello <b>World</b>')).toBe('Hello <b>World</b>');
      expect(sanitizeInput('<a href="javascript:alert(1)">Click</a>')).toBe('<a href="">Click</a>');
    });
  });

  describe('generateSlug', () => {
    it('should generate URL-friendly slugs', () => {
      expect(generateSlug('Hello World')).toBe('hello-world');
      expect(generateSlug('Property @ 123 Main St.')).toBe('property-123-main-st');
      expect(generateSlug('   Multiple   Spaces   ')).toBe('multiple-spaces');
      expect(generateSlug('Special!@#$%Characters')).toBe('specialcharacters');
    });
  });
});

describe('Business Logic Utils', () => {
  describe('calculateDealCommission', () => {
    it('should calculate commission correctly', () => {
      expect(calculateDealCommission(500000, 0.06)).toBe(30000);
      expect(calculateDealCommission(300000, 0.05)).toBe(15000);
      expect(calculateDealCommission(1000000, 0.04)).toBe(40000);
    });

    it('should handle agent split', () => {
      expect(calculateDealCommission(500000, 0.06, 0.5)).toBe(15000);
      expect(calculateDealCommission(400000, 0.05, 0.7)).toBe(14000);
    });
  });

  describe('calculatePropertyTax', () => {
    it('should calculate annual property tax', () => {
      expect(calculatePropertyTax(500000, 1.2)).toBe(6000);
      expect(calculatePropertyTax(750000, 0.8)).toBe(6000);
      expect(calculatePropertyTax(300000, 2.0)).toBe(6000);
    });
  });

  describe('calculateMortgagePayment', () => {
    it('should calculate monthly mortgage payment', () => {
      // $500k loan, 6% APR, 30 years
      const payment = calculateMortgagePayment(500000, 6, 30);
      expect(payment).toBeCloseTo(2997.75, 2);
    });

    it('should handle different loan terms', () => {
      // $300k loan, 5% APR, 15 years
      const payment = calculateMortgagePayment(300000, 5, 15);
      expect(payment).toBeCloseTo(2372.36, 2);
    });

    it('should return 0 for zero interest or principal', () => {
      expect(calculateMortgagePayment(0, 5, 30)).toBe(0);
      expect(calculateMortgagePayment(500000, 0, 30)).toBeCloseTo(1388.89, 2); // Principal only
    });
  });
});

describe('Date Utils', () => {
  describe('isValidDate', () => {
    it('should validate correct dates', () => {
      expect(isValidDate('2024-01-01')).toBe(true);
      expect(isValidDate('2024-12-31')).toBe(true);
      expect(isValidDate('2024-02-29')).toBe(true); // Leap year
    });

    it('should reject invalid dates', () => {
      expect(isValidDate('2023-02-29')).toBe(false); // Not a leap year
      expect(isValidDate('2024-13-01')).toBe(false); // Invalid month
      expect(isValidDate('2024-01-32')).toBe(false); // Invalid day
      expect(isValidDate('invalid-date')).toBe(false);
      expect(isValidDate('')).toBe(false);
    });
  });
});

describe('Data Utils', () => {
  describe('parseStringToNumber', () => {
    it('should parse valid number strings', () => {
      expect(parseStringToNumber('123')).toBe(123);
      expect(parseStringToNumber('123.45')).toBe(123.45);
      expect(parseStringToNumber('$1,234.56')).toBe(1234.56);
      expect(parseStringToNumber('1,000,000')).toBe(1000000);
    });

    it('should return default for invalid input', () => {
      expect(parseStringToNumber('invalid', 0)).toBe(0);
      expect(parseStringToNumber('', 100)).toBe(100);
      expect(parseStringToNumber('abc123', -1)).toBe(-1);
    });
  });

  describe('deepClone', () => {
    it('should create deep copies of objects', () => {
      const original = {
        name: 'John',
        address: {
          street: '123 Main St',
          city: 'New York',
        },
        hobbies: ['reading', 'coding'],
      };

      const cloned = deepClone(original);
      
      expect(cloned).toEqual(original);
      expect(cloned).not.toBe(original);
      expect(cloned.address).not.toBe(original.address);
      expect(cloned.hobbies).not.toBe(original.hobbies);
    });

    it('should handle null and undefined', () => {
      expect(deepClone(null)).toBe(null);
      expect(deepClone(undefined)).toBe(undefined);
    });

    it('should handle primitive values', () => {
      expect(deepClone(123)).toBe(123);
      expect(deepClone('hello')).toBe('hello');
      expect(deepClone(true)).toBe(true);
    });
  });
});

describe('Performance Utils', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  describe('debounce', () => {
    it('should debounce function calls', () => {
      const fn = vi.fn();
      const debouncedFn = debounce(fn, 100);

      debouncedFn();
      debouncedFn();
      debouncedFn();

      expect(fn).not.toHaveBeenCalled();

      vi.advanceTimersByTime(100);

      expect(fn).toHaveBeenCalledTimes(1);
    });

    it('should pass arguments to debounced function', () => {
      const fn = vi.fn();
      const debouncedFn = debounce(fn, 100);

      debouncedFn('arg1', 'arg2');

      vi.advanceTimersByTime(100);

      expect(fn).toHaveBeenCalledWith('arg1', 'arg2');
    });
  });

  describe('throttle', () => {
    it('should throttle function calls', () => {
      const fn = vi.fn();
      const throttledFn = throttle(fn, 100);

      throttledFn();
      throttledFn();
      throttledFn();

      expect(fn).toHaveBeenCalledTimes(1);

      vi.advanceTimersByTime(100);
      throttledFn();

      expect(fn).toHaveBeenCalledTimes(2);
    });
  });
});
