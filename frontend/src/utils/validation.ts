// Client-side form validation. This is UX only: the server is authoritative and re-checks
// everything (mirrors the backend rules; if they ever differ, the backend wins).
// Each validator returns an error message, or undefined when the value is valid.

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PASSWORD_MIN_LENGTH = 8

export function validateName(name: string): string | undefined {
  if (!name.trim()) return 'Name is required'
  return undefined
}

export function validateEmail(email: string): string | undefined {
  const value = email.trim()
  if (!value) return 'Email is required'
  if (!EMAIL_RE.test(value)) return 'Enter a valid email address'
  return undefined
}

/** Registration rule: at least 8 characters, with at least one letter and one number. */
export function validatePassword(password: string): string | undefined {
  if (!password) return 'Password is required'
  if (password.length < PASSWORD_MIN_LENGTH) return `Password must be at least ${PASSWORD_MIN_LENGTH} characters`
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return 'Password must include at least one letter and one number'
  }
  return undefined
}

/** Login only checks presence: the strength rule applies when a password is created, not entered. */
export function validateLoginPassword(password: string): string | undefined {
  return password ? undefined : 'Password is required'
}

/** Client-only field; never sent to the server. */
export function validateConfirmPassword(password: string, confirm: string): string | undefined {
  if (!confirm) return 'Please confirm your password'
  if (confirm !== password) return 'Passwords do not match'
  return undefined
}

const PHONE_RE = /^[0-9+\-\s]{7,15}$/

/** Phone is optional; only a non-empty value is checked. */
export function validatePhone(phone: string): string | undefined {
  const value = phone.trim()
  if (value && !PHONE_RE.test(value)) return 'Use 7–15 digits, spaces, + or -'
  return undefined
}
