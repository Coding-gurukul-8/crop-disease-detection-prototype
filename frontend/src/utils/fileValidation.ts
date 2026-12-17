// Client-side image validation. UX convenience only: the backend is authoritative and
// re-validates type, size and content.

export const ALLOWED_IMAGE_TYPES: readonly string[] = ['image/jpeg', 'image/png', 'image/webp']

const MAX_UPLOAD_MB = Number(import.meta.env.VITE_MAX_UPLOAD_SIZE_MB) || 10

/** Returns a user-facing error message, or undefined when the file is acceptable. */
export function validateImageFile(file: File): string | undefined {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) return 'Please upload a JPEG, PNG, or WEBP image'
  if (file.size > MAX_UPLOAD_MB * 1024 * 1024) {
    return `File is too large — please upload an image under ${MAX_UPLOAD_MB}MB`
  }
  return undefined
}
