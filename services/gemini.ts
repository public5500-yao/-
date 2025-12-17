
import { GoogleGenAI, Type, GenerateContentResponse, Modality } from "@google/genai";
import { Language, TranslationResult } from "../types";

// Always use the recommended initialization with direct process.env.API_KEY
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const SYSTEM_INSTRUCTION = `You are a world-class professional translator specializing in Italian and Chinese. 
Your goal is to provide accurate, culturally nuanced, and natural-sounding translations.
For every translation:
1. Provide the main translation.
2. Provide phonetic pronunciation (Pinyin for Chinese, IPA or stress markers for Italian).
3. Explain any cultural nuances, idioms, or specific register (formal/informal) used.
4. Give 2-3 common usage examples.
Always return valid JSON.`;

export const translateText = async (
  text: string, 
  sourceLang: Language, 
  targetLang: Language
): Promise<TranslationResult> => {
  const sourceName = sourceLang === Language.ITALIAN ? 'Italian' : 'Chinese';
  const targetName = targetLang === Language.ITALIAN ? 'Italian' : 'Chinese';

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `Translate the following text from ${sourceName} to ${targetName}: "${text}"`,
    config: {
      systemInstruction: SYSTEM_INSTRUCTION,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          translatedText: { type: Type.STRING },
          pronunciation: { type: Type.STRING },
          culturalNotes: { type: Type.STRING },
          examples: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                original: { type: Type.STRING },
                translated: { type: Type.STRING }
              }
            }
          }
        },
        required: ["translatedText"]
      }
    }
  });

  try {
    return JSON.parse(response.text || '{}') as TranslationResult;
  } catch (e) {
    return { translatedText: response.text || 'Translation error' };
  }
};

export const translateImage = async (
  base64Image: string,
  targetLang: Language
): Promise<TranslationResult> => {
  const targetName = targetLang === Language.ITALIAN ? 'Italian' : 'Chinese';

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: {
      parts: [
        { inlineData: { data: base64Image, mimeType: 'image/jpeg' } },
        { text: `Identify all text in this image and translate it to ${targetName}. Focus on signs, menus, or documents.` }
      ]
    },
    config: {
      systemInstruction: SYSTEM_INSTRUCTION,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          translatedText: { type: Type.STRING, description: 'The full translation of the text found in the image' },
          pronunciation: { type: Type.STRING },
          culturalNotes: { type: Type.STRING },
          examples: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                original: { type: Type.STRING },
                translated: { type: Type.STRING }
              }
            }
          }
        },
        required: ["translatedText"]
      }
    }
  });

  try {
    return JSON.parse(response.text || '{}') as TranslationResult;
  } catch (e) {
    return { translatedText: response.text || 'Vision error' };
  }
};

export const generateSpeech = async (text: string, lang: Language) => {
  const voiceName = lang === Language.ITALIAN ? 'Kore' : 'Puck'; // Kore (IT vibe), Puck (ZH vibe)
  
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-preview-tts",
    contents: [{ parts: [{ text }] }],
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName },
        },
      },
    },
  });

  return response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
};

// PCM Audio Utilities following recommended implementation
export const encodeAudio = (bytes: Uint8Array) => {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
};

export const decodeAudio = (base64: string) => {
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
};

export async function decodeAudioDataToBuffer(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number = 24000,
  numChannels: number = 1
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}
