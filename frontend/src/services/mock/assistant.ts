import type { Prediction } from '@/types'

export interface AssistantChatRequest {
  message: string
  prediction_id?: number
}

export interface AssistantChatResponse {
  reply: string
  suggested_prompts: string[]
}

const EXPERT_NOTE =
  'For serious, rapidly spreading, or uncertain crop problems, consult a local agricultural expert.'

function listItems(items: string[], fallback: string): string {
  return items.length > 0
    ? items.map((item) => `• ${item}`).join('\n')
    : fallback
}

function has(text: string, pattern: RegExp): boolean {
  return pattern.test(text)
}

function predictionPrompts(prediction?: Prediction): string[] {
  if (!prediction) {
    return [
      'How do I take a good leaf photo?',
      'How can I prevent crop diseases?',
      'How often should I water my plants?',
    ]
  }

  return [
    `What are the symptoms of ${prediction.disease}?`,
    `How can I manage ${prediction.disease}?`,
    `How can I prevent this on my ${prediction.crop}?`,
  ]
}

function predictionSummary(prediction: Prediction): string {
  return [
    `Here is the result saved for your ${prediction.crop} scan:`,
    `• Detected condition: ${prediction.disease}`,
    `• Recorded severity: ${prediction.severity ?? 'not recorded'}`,
    `• Prediction confidence: ${Math.round(prediction.confidence * 100)}%`,
    '',
    prediction.disease_info.description,
    '',
    'This is an AI screening result, not a confirmed diagnosis. Check the plant and seek expert confirmation if the result is uncertain.',
  ].join('\n')
}

export function createAssistantReply(
  rawMessage: string,
  prediction?: Prediction,
): AssistantChatResponse {
  const message = rawMessage.trim()
  const lower = message.toLowerCase()
  const prompts = predictionPrompts(prediction)

  if (!message) {
    return {
      reply: 'Please type a question about your crops, a scan result, or how to use the app.',
      suggested_prompts: prompts,
    }
  }

  if (/^(hi|hello|hey|good morning|good afternoon|good evening)[!. ]*$/.test(lower)) {
    return {
      reply: 'Hello! I’m AgriBot. I can help you understand crop diseases, plant care, scan results, and the features of this app. What would you like help with?',
      suggested_prompts: prompts,
    }
  }

  // App instructions are checked before photo keywords so "how do I upload a photo?"
  // receives app guidance rather than only photography advice.
  if (has(lower, /\b(app|website|dashboard|profile|account|login|log in|sign in|sign up|register|password|history|previous scans|my scans|upload|uploading|new scan|where can i|how do i use|how to use|how does this work|features|settings|field records|organize)\b/)) {
    let reply = [
      'Here is how to use the crop-disease app:',
      '• Dashboard: view your overview and recent activity.',
      '• New Scan: open the scan page and choose a crop or leaf image.',
      '• Crop hint: add the crop name if you know it.',
      '• Results: review the predicted condition, confidence, severity and guidance.',
      '• Scan history: revisit previous scan results.',
      '• Fields and records: organize information about your farm.',
      '',
      'To upload an image, open New Scan, select or drag in a supported image, then start the scan.',
    ].join('\n')

    if (has(lower, /\b(profile|account|login|log in|sign in|sign up|register|password|settings)\b/)) {
      reply += '\n\nFor account or profile settings, open your profile menu and choose the relevant settings page.'
    }

    if (has(lower, /\b(history|previous scans|my scans)\b/)) {
      reply += '\n\nOpen the scan history section to find saved results. Select a result to view its details.'
    }

    return { reply, suggested_prompts: prompts }
  }

  if (prediction && has(lower, /\b(treat|treatment|manage|management|control|cure|medicine|spray|remedy|what should i do)\b/)) {
    return {
      reply: [
        `Management guidance for the ${prediction.disease} result on your ${prediction.crop}:`,
        '',
        listItems(
          prediction.disease_info.management,
          'No management guidance is available in this scan record.',
        ),
        '',
        'First check that the symptoms match the scan result. Follow locally approved agricultural guidance; do not apply a chemical treatment based only on an AI result.',
        EXPERT_NOTE,
      ].join('\n'),
      suggested_prompts: prompts,
    }
  }

  if (prediction && has(lower, /\b(prevent|prevention|stop|avoid|spread|spreading)\b/)) {
    return {
      reply: [
        `Prevention guidance for ${prediction.disease} on ${prediction.crop}:`,
        '',
        listItems(
          prediction.disease_info.prevention,
          'No prevention guidance is available in this scan record.',
        ),
        '',
        EXPERT_NOTE,
      ].join('\n'),
      suggested_prompts: prompts,
    }
  }

  if (prediction && has(lower, /\b(symptom|symptoms|signs|look like|identify|appearance)\b/)) {
    return {
      reply: [
        `The saved scan identifies ${prediction.disease} on ${prediction.crop}.`,
        '',
        'Symptoms recorded for this condition:',
        listItems(
          prediction.disease_info.symptoms,
          'No symptom list is available in this scan record.',
        ),
        '',
        'Compare these signs with the actual plant. Similar symptoms can have different causes.',
      ].join('\n'),
      suggested_prompts: prompts,
    }
  }

  if (prediction && has(lower, /\b(this scan|my scan|my result|my crop|my plant|what disease|what is it|explain|result|severity|confidence|detected)\b/)) {
    return { reply: predictionSummary(prediction), suggested_prompts: prompts }
  }

  if (has(lower, /\b(water|watering|irrigat|dry soil|overwater|underwater|thirsty)\b/)) {
    return {
      reply: [
        'Good watering depends on the crop, soil, weather and growth stage.',
        '• Check the soil near the root zone before watering.',
        '• Water the root area rather than repeatedly wetting the leaves.',
        '• Avoid waterlogging and make sure excess water can drain.',
        '• Water needs may increase during hot, dry weather.',
        '',
        'There is no single watering schedule that suits every crop. Check local crop guidance for your variety and growing conditions.',
      ].join('\n'),
      suggested_prompts: prompts,
    }
  }

  if (has(lower, /\b(soil|sandy|clay|loam|pH|compost|organic matter|drainage|soil health)\b/)) {
    return {
      reply: [
        'Healthy soil supports strong roots and better crop growth.',
        '• Check soil texture and drainage.',
        '• Add suitable, well-decomposed organic matter when appropriate.',
        '• Avoid repeatedly working soil when it is very wet.',
        '• A soil test can help identify pH and nutrient issues.',
        '',
        'The best soil improvement depends on your crop and local soil-test results.',
      ].join('\n'),
      suggested_prompts: prompts,
    }
  }

  if (has(lower, /\b(pest|insect|bug|aphid|whitefly|caterpillar|worm|mite|borer)\b/)) {
    return {
      reply: [
        'For a possible pest problem, start by identifying the pest before choosing a control method.',
        '• Check both sides of leaves and inspect new growth.',
        '• Look for feeding marks, eggs, webbing or visible insects.',
        '• Monitor whether the problem is spreading across plants.',
        '• Use locally recommended integrated pest-management practices.',
        '',
        'A clear close-up photo of the affected plant and the pest can help with identification. Avoid using pesticides without confirming the pest and checking local guidance.',
        EXPERT_NOTE,
      ].join('\n'),
      suggested_prompts: prompts,
    }
  }

  if (has(lower, /\b(fertilizer|fertiliser|fertilize|fertilise|nutrient|nitrogen|phosphorus|potassium|deficiency|yellow leaves|yellowing)\b/)) {
    return {
      reply: [
        'Nutrient problems can affect leaf colour, growth and crop development, but similar signs can also be caused by pests, disease, or watering problems.',
        '• Check whether symptoms affect older leaves, newer leaves, or the whole plant.',
        '• Check soil moisture and root condition.',
        '• A soil test can help identify nutrient shortages or pH problems.',
        '• Choose fertilizer based on the crop, growth stage and test results.',
        '',
        'Avoid adding fertilizer without identifying the likely cause; excess nutrients can also harm plants.',
        EXPERT_NOTE,
      ].join('\n'),
      suggested_prompts: prompts,
    }
  }

  if (has(lower, /\b(grow|growth|planting|seed|seedling|transplant|spacing|pruning|harvest|crop care|healthy plant)\b/)) {
    return {
      reply: [
        'Good crop care starts with matching practices to the crop and its growth stage.',
        '• Use healthy seeds or planting material.',
        '• Follow suitable spacing for airflow and light.',
        '• Check soil moisture regularly.',
        '• Monitor leaves and stems for unusual changes.',
        '• Keep records of planting, watering and visible crop problems.',
        '',
        'The right advice depends on the crop and growing conditions.',
      ].join('\n'),
      suggested_prompts: prompts,
    }
  }

  if (has(lower, /\b(photo|picture|image|camera|blurry|blur|focus|lighting)\b/)) {
    return {
      reply: [
        'For a useful crop image:',
        '• Photograph the affected leaf clearly, preferably with the whole leaf visible.',
        '• Use natural, even lighting.',
        '• Keep the affected area in focus.',
        '• Avoid blur, strong shadows and overlapping leaves.',
        '• If possible, take another photo of the whole plant for context.',
        '',
        'You can upload the image through New Scan. If image upload is available in this chat, you can also attach it here.',
      ].join('\n'),
      suggested_prompts: prompts,
    }
  }

  if (has(lower, /\b(blight|early blight|late blight)\b/)) {
    return {
      reply: [
        'Blight is a general term used for plant diseases that can cause symptoms such as leaf spots, browning and damaged plant tissue.',
        'Different blights affect different crops and may have different causes. The word “blight” alone is not enough to identify the exact disease.',
        '',
        'Check the crop, visible symptoms and growing conditions. Compare them with reliable local crop guidance before taking action.',
        EXPERT_NOTE,
      ].join('\n'),
      suggested_prompts: prompts,
    }
  }

  if (has(lower, /\b(prevent|prevention|healthy|spread|disease control|protect|infection)\b/)) {
    return {
      reply: [
        'Some general practices that help reduce crop-disease risk are:',
        '• Use healthy seeds and planting material.',
        '• Keep tools and growing areas clean.',
        '• Provide suitable plant spacing and airflow.',
        '• Avoid waterlogging and unnecessary leaf wetness.',
        '• Monitor crops regularly for unusual symptoms.',
        '• Remove affected plant material only when recommended for that condition.',
        '',
        'The best prevention plan depends on the crop and the disease.',
        EXPERT_NOTE,
      ].join('\n'),
      suggested_prompts: prompts,
    }
  }

  return {
    reply: [
      'I can help with crop diseases, plant care and using this app.',
      '',
      'For a more useful answer, include the crop name and describe what you want to know. For example:',
      '• “Why are my tomato leaves turning yellow?”',
      '• “How should I check whether my soil is too wet?”',
      '• “How can I identify pests on my pepper plants?”',
      '• “Where can I find my previous scan results?”',
      '',
      'I can provide general guidance, but a local agricultural expert should confirm serious or uncertain crop problems.',
    ].join('\n'),
    suggested_prompts: prompts,
  }
}

/**
 * Production backend contract:
 * POST /assistant/chat accepts AssistantChatRequest and returns
 * AssistantChatResponse. Connect an LLM on the backend for genuinely
 * open-ended conversation; keep this response shape for frontend compatibility.
 */
