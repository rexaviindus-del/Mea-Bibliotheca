
import { GoogleGenAI, Type } from "@google/genai";
import { Book } from "../types";

const getAI = () => new GoogleGenAI({ apiKey: process.env.API_KEY });

export const fetchBookMetadata = async (query: string): Promise<Partial<Book> | null> => {
  try {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `You are a professional librarian for the Mea Bibliotheca system. Perform a search for the book with identifier: "${query}". 
      Return the most accurate metadata available in JSON format.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            subtitle: { type: Type.STRING },
            author: { type: Type.STRING },
            genre: { type: Type.STRING },
            publishedYear: { type: Type.INTEGER },
            summary: { type: Type.STRING },
            isbn: { type: Type.STRING }
          },
          required: ["title", "author", "genre", "summary"]
        }
      }
    });

    if (response.text) {
      return JSON.parse(response.text.trim());
    }
    return null;
  } catch (error) {
    console.error("Gemini Error:", error);
    return null;
  }
};

export const generateBookCover = async (title: string, author: string, genre: string): Promise<string | null> => {
  try {
    const ai = getAI();
    const prompt = `A beautiful, high-quality, professional book cover art for a book titled "${title}" by ${author}. Genre: ${genre}. The style should be elegant, artistic, and evocative. No text on the cover, just the central artistic concept. Clean, high-resolution masterpiece.`;
    
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: { parts: [{ text: prompt }] },
    });

    for (const part of response.candidates[0].content.parts) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    return null;
  } catch (error) {
    console.error("Image Generation Error:", error);
    return null;
  }
};

export const interpretVoiceCommand = async (transcript: string): Promise<{ command: string, value?: string } | null> => {
  try {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Interpret the user's voice command for a library app: "${transcript}".
      Map it to one of these commands:
      1. SEARCH: value = search query
      2. NAVIGATE: value = 'Dashboard' | 'Library' | 'Shelves' | 'Statistics' | 'Settings' | 'AddBook'
      3. FILTER_GENRE: value = genre name
      4. CLEAR: value = null
      5. UNKNOWN: value = null
      
      Return JSON only.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            command: { type: Type.STRING },
            value: { type: Type.STRING, nullable: true }
          },
          required: ["command"]
        }
      }
    });
    
    if (response.text) {
      return JSON.parse(response.text.trim());
    }
    return null;
  } catch (error) {
    return null;
  }
};

export const askLibrarian = async (message: string, libraryContext: Book[]): Promise<string> => {
  try {
    const ai = getAI();
    const userName = localStorage.getItem('spurgeon_current_user') || 'User';
    
    const contextStr = libraryContext.map(b => 
      `- ${b.title} by ${b.author} (Shelf: ${b.shelf || 'N/A'})`
    ).join('\n');

    const systemInstruction = `You are the Mea Bibliotheca Guide. 
    You are helping ${userName} manage their personal home library.
    Library Context:
    ${contextStr}
    
    Always be professional, concise, and friendly. Reference the user as ${userName}.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: message,
      config: {
        systemInstruction: systemInstruction,
      },
    });

    return response.text || "I'm sorry, I couldn't process that request.";
  } catch (error) {
    console.error("Librarian AI Error:", error);
    return "The guide is currently unreachable. Please check your connection.";
  }
};
