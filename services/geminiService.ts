
import { GoogleGenAI } from "@google/genai";

export const generateWithGemini = async (
  prompt: string,
  systemInstruction: string,
  imagePart?: { data: string; mimeType: string }
): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || "" });
  
  const parts: any[] = [{ text: prompt }];
  if (imagePart) {
    parts.push({
      inlineData: imagePart
    });
  }

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: [{ role: 'user', parts }],
    config: {
      systemInstruction: systemInstruction,
      temperature: 0.7,
      topK: 64,
      topP: 0.95,
    },
  });

  return response.text || "No content generated.";
};
