// Help Center copy. PLACEHOLDER wording: review with a domain expert before launch.

export const FAQ_CATEGORIES = ['Getting started', 'Scanning tips', 'Understanding results', 'Account'] as const
export type FaqCategory = (typeof FAQ_CATEGORIES)[number]

export interface FaqItem {
  id: string
  category: FaqCategory
  question: string
  answer: string
}

export const FAQ_ITEMS: FaqItem[] = [
  { id: 'what-is', category: 'Getting started', question: 'What is CropCare?', answer: 'CropCare helps you spot crop diseases early. You photograph a leaf, and the app suggests what the problem might be along with prevention and management steps.' },
  { id: 'cost', category: 'Getting started', question: 'Does it cost anything to try?', answer: 'This prototype is free to try. Pricing, if any, has not been decided.' },
  { id: 'crops', category: 'Getting started', question: 'Which crops are supported?', answer: 'The list of supported crops and diseases is on the About page. It is a small starter set and will grow over time.' },
  { id: 'first-scan', category: 'Getting started', question: 'How do I run my first scan?', answer: 'Log in, choose New Scan, upload or drop a clear photo of one leaf, then wait a few seconds for the result.' },
  { id: 'light', category: 'Scanning tips', question: 'What kind of photo works best?', answer: 'Use daylight, keep the leaf in focus, and fill most of the frame with a single leaf against a plain background.' },
  { id: 'multiple', category: 'Scanning tips', question: 'Can I scan several leaves in one photo?', answer: 'Not yet. Scan one leaf at a time. Photos with many leaves or a busy background lower accuracy.' },
  { id: 'file', category: 'Scanning tips', question: 'Which image formats can I upload?', answer: 'JPEG, PNG and WEBP images up to the size limit shown on the scan page.' },
  { id: 'confidence', category: 'Understanding results', question: 'What does the confidence number mean?', answer: 'It shows how sure the model is about its top guess. A low value means the result is uncertain, so retake the photo or ask a local expert.' },
  { id: 'accurate', category: 'Understanding results', question: 'Is the diagnosis always right?', answer: 'No. In this prototype predictions are simulated sample data and are not farming advice. Always confirm with an agricultural expert before acting.' },
  { id: 'feedback', category: 'Understanding results', question: 'How do I tell you a result was wrong?', answer: 'Open a result and use the feedback control to mark it correct or incorrect, and optionally tell us the actual disease.' },
  { id: 'profile', category: 'Account', question: 'How do I change my details?', answer: 'Open Profile and choose Edit Profile. Your email address cannot be changed.' },
  { id: 'reset', category: 'Account', question: 'I forgot my password. What now?', answer: 'Use the Forgot password link on the log-in page. In this prototype no real email is sent.' },
  { id: 'tour', category: 'Account', question: 'Can I see the product tour again?', answer: 'Yes. Log in and use Replay tour on this page or on your Profile.' },
]

export interface PhotoTip {
  id: string
  title: string
  body: string
}

export const PHOTO_TIPS: PhotoTip[] = [
  { id: 'daylight', title: 'Use daylight', body: 'Soft morning or afternoon light shows spots clearly. Avoid harsh shadows and flash.' },
  { id: 'frame', title: 'Fill the frame', body: 'Get close enough that one leaf takes up most of the picture.' },
  { id: 'steady', title: 'Hold steady', body: 'Rest your elbows or the phone on something so the image is sharp.' },
  { id: 'dry', title: 'Wipe off water or dust', body: 'Droplets and mud can look like disease. Clean the leaf gently first.' },
]
