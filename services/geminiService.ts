
import { GoogleGenAI } from "@google/genai";
import { convertToHtml } from "mammoth";

// Helper to read file as base64
const readFileBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const base64 = result.split(',')[1];
      resolve(base64);
    };
    reader.onerror = () => reject(new Error("Failed to read file bytes."));
    reader.readAsDataURL(file);
  });
};

export const processDocument = async (
  file: File, 
  onProgress?: (msg: string) => void
): Promise<{ title: string; content: string }> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  // Using Flash for significantly faster typesetting speed (up to 3x faster than Pro)
  const modelId = "gemini-3-flash-preview";

  let contentPart: any;

  try {
    if (onProgress) onProgress("Reading document...");

    if (file.size > 20 * 1024 * 1024) {
      throw new Error("File is too large (max 20MB).");
    }

    const fileName = file.name.toLowerCase();

    if (fileName.endsWith('.docx') || file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
      if (onProgress) onProgress("Extracting text...");
      const arrayBuffer = await file.arrayBuffer();
      const result = await convertToHtml({ arrayBuffer });
      contentPart = { text: `Word Document Content (HTML):\n${result.value}` };
    } 
    else if (file.type === 'application/pdf' || file.type.startsWith('image/')) {
      if (onProgress) onProgress("Visualizing layout...");
      const base64Data = await readFileBase64(file);
      contentPart = {
        inlineData: {
          mimeType: file.type,
          data: base64Data
        }
      };
    } 
    else {
      if (onProgress) onProgress("Streaming content...");
      const text = await file.text();
      contentPart = { text: `Document Content:\n${text}` };
    }

    if (onProgress) onProgress("Gemini Flash is typesetting...");

    const prompt = `
      Task: Convert the input into a professional Markdown ebook.
      Return ONLY valid JSON: {"title": "String", "content": "Markdown String"}.
      
      Requirements:
      1. Use # for Title, ##/### for sections.
      2. Remove noise (headers, footers, page nums).
      3. Format math as LaTeX ($/$$), code as backticks.
      4. Use blockquotes for emphasis.
    `;

    const response = await ai.models.generateContent({
      model: modelId,
      contents: {
        parts: [
          contentPart,
          { text: prompt }
        ]
      },
      config: {
        responseMimeType: "application/json",
        // Lower thinking budget for typesetting to maximize speed
        thinkingConfig: { thinkingBudget: 1000 } 
      }
    });

    if (onProgress) onProgress("Finalizing layout...");

    const textResponse = response.text;
    if (!textResponse) throw new Error("Processing failed.");

    try {
      const json = JSON.parse(textResponse.trim());
      return {
        title: json.title || file.name.replace(/\.[^/.]+$/, ""),
        content: json.content || "Empty content."
      };
    } catch (e) {
      return { title: file.name, content: textResponse };
    }

  } catch (error: any) {
    console.error("Typesetting error:", error);
    throw new Error(error.message || "Failed to process document.");
  }
};

export interface ResearchSource {
  title: string;
  uri: string;
}

export interface ResearchResult {
  text: string;
  sources: ResearchSource[];
}

export const researchTopic = async (topic: string, bookContext: string): Promise<ResearchResult> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const modelId = "gemini-3-flash-preview";

  try {
    const prompt = `Research: "${topic}". Context: "${bookContext.substring(0, 1000)}". Provide verified insights with sources.`;

    const response = await ai.models.generateContent({
      model: modelId,
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        thinkingConfig: { thinkingBudget: 0 } // Fast grounding
      },
    });

    const text = response.text || "No insights found.";
    const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    const sources: ResearchSource[] = chunks
      .filter((chunk: any) => chunk.web?.uri)
      .map((chunk: any) => ({ 
          title: chunk.web.title || "Source", 
          uri: chunk.web.uri 
      }));

    const uniqueSources = Array.from(new Map(sources.map(s => [s.uri, s])).values());
    return { text, sources: uniqueSources };
  } catch (error) {
    console.error("Research error:", error);
    throw new Error("Research failed.");
  }
};
