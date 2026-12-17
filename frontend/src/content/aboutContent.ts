// All About-page copy lives here. HONESTY RULE: no dataset names or accuracy figures until they are
// real. Replace the PLACEHOLDER_* values after training; the prototype notice then disappears.

export interface AboutSection {
  title: string
  paragraphs?: string[]
  bullets?: string[]
}

export const aboutProject: AboutSection = {
  title: 'About This Project',
  paragraphs: [
    'CropCare helps you check a crop leaf for signs of disease: upload a photo and get a likely diagnosis with symptoms, prevention and management guidance.',
    'This is a prototype running on mock data. Its results are simulated and must not be used for real farming decisions.',
  ],
}

export const aboutDataset: AboutSection = {
  title: 'The Dataset',
  bullets: [
    'Dataset: PLACEHOLDER_DATASET_NAME',
    'Number of images: PLACEHOLDER_IMAGE_COUNT',
    'Source and licence: PLACEHOLDER_DATASET_SOURCE',
  ],
}

export const aboutModel: AboutSection = {
  title: 'The Model',
  paragraphs: ['An image classification model is planned. It has not been trained yet.'],
  bullets: ['Architecture: PLACEHOLDER_MODEL_ARCHITECTURE', 'Test accuracy: PLACEHOLDER_ACCURACY'],
}

export const aboutLimitations: AboutSection = {
  title: 'Known Limitations',
  bullets: [
    'Training photos taken in lab-style conditions differ from field photos, so real-world results can be worse.',
    'Each photo should show a single leaf, clearly lit and in focus.',
    'Only a limited set of crops and diseases is covered. Other problems may be reported as one of these.',
    'CropCare is not a replacement for an agronomist or your local agricultural extension officer.',
  ],
}

export const hasPlaceholders = [aboutProject, aboutDataset, aboutModel, aboutLimitations].some((section) =>
  JSON.stringify(section).includes('PLACEHOLDER_'),
)
