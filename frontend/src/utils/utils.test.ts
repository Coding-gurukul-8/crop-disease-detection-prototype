import { describe, expect, it } from 'vitest'
import { cn } from '@/utils/cn'
import { formatDate, formatFileSize, formatPercent, getInitials, timeAgo } from '@/utils/format'
import { ALLOWED_IMAGE_TYPES, validateImageFile } from '@/utils/fileValidation'
import {
  validateConfirmPassword,
  validateEmail,
  validateLoginPassword,
  validateName,
  validatePassword,
  validatePhone,
} from '@/utils/validation'

describe('getInitials', () => {
  it('uses first letters of the first and last word', () => expect(getInitials('Demo Farmer')).toBe('DF'))
  it('gives one letter for a single word', () => expect(getInitials('madonna')).toBe('M'))
  it('returns ? for empty or whitespace names', () => {
    expect(getInitials('')).toBe('?')
    expect(getInitials('   ')).toBe('?')
  })
  it('ignores middle names and extra spaces', () => expect(getInitials('  anil   kumar  sharma ')).toBe('AS'))
})

describe('format helpers', () => {
  it('formatPercent rounds a 0-1 fraction', () => {
    expect(formatPercent(0.874)).toBe('87%')
    expect(formatPercent(1)).toBe('100%')
    expect(formatPercent(0)).toBe('0%')
  })
  it('formatDate returns a dash for invalid input', () => expect(formatDate('not-a-date')).toBe('—'))
  it('formatDate formats a valid ISO date', () => expect(formatDate('2026-12-12T10:00:00Z')).toMatch(/12/))
  it('timeAgo reports hours in the past', () => {
    const now = new Date('2026-12-15T12:00:00Z')
    expect(timeAgo('2026-12-15T10:00:00Z', now)).toBe('2 hours ago')
  })
  it('timeAgo reports very recent times as just now', () => {
    const now = new Date('2026-12-15T12:00:00Z')
    expect(timeAgo('2026-12-15T11:59:50Z', now)).toBe('just now')
  })
  it('formatFileSize uses KB and MB', () => {
    expect(formatFileSize(320 * 1024)).toBe('320 KB')
    expect(formatFileSize(1.5 * 1024 * 1024)).toBe('1.5 MB')
  })
})

describe('cn', () => {
  it('merges conflicting Tailwind classes, last wins', () => expect(cn('p-2', 'p-4')).toBe('p-4'))
  it('drops falsy values', () => expect(cn('a', null, undefined, 'c')).toBe('a c'))
})

describe('validation', () => {
  it('requires and checks email format', () => {
    expect(validateEmail('')).toBe('validation.emailRequired')
    expect(validateEmail('nope')).toBe('validation.emailInvalid')
    expect(validateEmail(' a@b.co ')).toBeUndefined()
  })
  it('enforces the password rule: 8+ chars, a letter and a number', () => {
    expect(validatePassword('')).toBe('validation.passwordRequired')
    expect(validatePassword('abc123')).toBe('validation.passwordMin')
    expect(validatePassword('abcdefgh')).toBe('validation.passwordComplexity')
    expect(validatePassword('12345678')).toBe('validation.passwordComplexity')
    expect(validatePassword('Demo@1234')).toBeUndefined()
  })
  it('login only checks that a password is present', () => {
    expect(validateLoginPassword('')).toBe('validation.passwordRequired')
    expect(validateLoginPassword('x')).toBeUndefined()
  })
  it('validates name, confirm password and optional phone', () => {
    expect(validateName('  ')).toBe('validation.nameRequired')
    expect(validateConfirmPassword('a1', '')).toBe('validation.confirmRequired')
    expect(validateConfirmPassword('a1', 'b2')).toBe('validation.passwordMismatch')
    expect(validatePhone('')).toBeUndefined()
    expect(validatePhone('abc')).toBe('validation.phoneInvalid')
    expect(validatePhone('+91 98765 43210')).toBeUndefined()
  })
})

describe('validateImageFile', () => {
  const file = (type: string, bytes = 10) => new File([new Uint8Array(bytes)], 'x', { type })
  it('accepts jpeg, png and webp', () => {
    for (const type of ALLOWED_IMAGE_TYPES) expect(validateImageFile(file(type))).toBeUndefined()
  })
  it('rejects other types with the specified message', () => {
    expect(validateImageFile(file('application/pdf'))).toBe('Please upload a JPEG, PNG, or WEBP image')
  })
  it('rejects files over the size limit', () => {
    expect(validateImageFile(file('image/jpeg', 11 * 1024 * 1024))).toBe('File is too large — please upload an image under 10MB')
  })
})
