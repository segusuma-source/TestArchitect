
import { Settings } from '../types';

export const getImageCaption = async (file: File, settings: Settings): Promise<string> => {
  if (!settings.hfToken) throw new Error("API Key missing");
  
  const response = await fetch(
    `https://api-inference.huggingface.co/models/${settings.imageModel}`,
    {
      headers: { Authorization: `Bearer ${settings.hfToken}` },
      method: "POST",
      body: file,
    }
  );
  
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || "Failed to process image");
  }
  
  const result = await response.json();
  return result[0]?.generated_text || "A screenshot of a user interface";
};

export const generateTestCases = async (
  prompt: string, 
  settings: Settings,
  systemPrompt: string
): Promise<string> => {
  if (!settings.hfToken) throw new Error("API Key missing");

  const fullPrompt = `<s>[INST] ${systemPrompt}\n\nUSER REQUEST:\n${prompt} [/INST]`;

  const response = await fetch(
    `https://api-inference.huggingface.co/models/${settings.llmModel}`,
    {
      headers: { 
        Authorization: `Bearer ${settings.hfToken}`,
        "Content-Type": "application/json"
      },
      method: "POST",
      body: JSON.stringify({
        inputs: fullPrompt,
        parameters: {
          max_new_tokens: 2000,
          temperature: 0.7,
          top_p: 0.9,
          return_full_text: false
        }
      }),
    }
  );

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || "Failed to generate text");
  }

  const result = await response.json();
  // Handling different HF response formats
  if (Array.isArray(result)) {
    return result[0].generated_text;
  }
  return result.generated_text || "No response generated";
};
