// PLACEHOLDER legal copy. Not legal advice: have a lawyer review and replace before any real launch.

export interface LegalSection {
  id: string
  title: string
  paragraphs: string[]
}

export interface LegalDoc {
  title: string
  description: string
  updated: string
  sections: LegalSection[]
}

export const privacyDoc: LegalDoc = {
  title: 'Privacy Policy',
  description: 'How CropCare handles your information. Placeholder text for the prototype.',
  updated: 'Last updated: placeholder date',
  sections: [
    { id: 'overview', title: '1. Overview', paragraphs: ['This policy explains what information CropCare collects, why, and the choices you have. CropCare is a student prototype, so everything here describes intended behaviour and must be confirmed before launch.'] },
    { id: 'information', title: '2. Information we collect', paragraphs: ['Account details you give us: name, email address, and optionally phone number, location, farm size and preferred crops.', 'Content you upload: leaf photos and the results generated from them, plus any feedback you submit.', 'Basic technical data such as browser type and the time of requests, used to keep the service running.'] },
    { id: 'use', title: '3. How we use information', paragraphs: ['To provide diagnoses, keep your scan history, and show your dashboard.', 'To improve the model, only if you choose to send feedback on a result.'] },
    { id: 'sharing', title: '4. Sharing', paragraphs: ['We do not sell personal information. We may share data with service providers who host or operate CropCare, under agreements that limit their use of it.'] },
    { id: 'retention', title: '5. Retention and deletion', paragraphs: ['We keep your data while your account is active. You will be able to export or delete your data from your account settings once those features are available.'] },
    { id: 'security', title: '6. Security', paragraphs: ['We use reasonable safeguards, but no online service is completely secure. In this prototype, sample accounts are stored in your browser and are not secure. Never enter a real password.'] },
    { id: 'children', title: '7. Children', paragraphs: ['CropCare is not directed at children under 13, and we do not knowingly collect their information.'] },
    { id: 'contact', title: '8. Contact', paragraphs: ['Questions about this policy? Use the contact form on the Help page.'] },
  ],
}

export const termsDoc: LegalDoc = {
  title: 'Terms of Service',
  description: 'The rules for using CropCare. Placeholder text for the prototype.',
  updated: 'Last updated: placeholder date',
  sections: [
    { id: 'acceptance', title: '1. Acceptance of terms', paragraphs: ['By creating an account or using CropCare you agree to these terms. If you do not agree, please do not use the service.'] },
    { id: 'service', title: '2. The service', paragraphs: ['CropCare analyses leaf photos and suggests possible diseases and general management steps. It is an aid, not a replacement for a qualified agronomist.'] },
    { id: 'accuracy', title: '3. No guarantee of accuracy', paragraphs: ['Predictions can be wrong. You are responsible for decisions you make about your crops. Confirm important findings with a local agricultural expert before applying treatments.'] },
    { id: 'accounts', title: '4. Your account', paragraphs: ['Keep your password confidential and give accurate information. You are responsible for activity under your account.'] },
    { id: 'content', title: '5. Your content', paragraphs: ['You keep ownership of the photos you upload. You give CropCare permission to store and process them to provide the service.'] },
    { id: 'acceptable-use', title: '6. Acceptable use', paragraphs: ['Do not misuse the service, attempt to break or overload it, or upload unlawful content.'] },
    { id: 'liability', title: '7. Limitation of liability', paragraphs: ['To the extent allowed by law, CropCare is provided “as is” and its makers are not liable for crop loss or other damages arising from its use.'] },
    { id: 'changes', title: '8. Changes', paragraphs: ['We may update these terms. Continued use after a change means you accept the new terms.'] },
  ],
}
