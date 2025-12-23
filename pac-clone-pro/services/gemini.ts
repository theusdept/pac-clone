import { GoogleGenAI } from "@google/genai";

export const getGhostCommentary = async (
  event: 'death' | 'level_start' | 'power_pellet' | 'win',
  score: number
) => {
  try {
    // Correct initialization as per guidelines
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });
    
    const prompt = `You are the ghosts from Pac-Man. Briefly provide a funny, snarky, or intimidating 1-sentence commentary about the player's current situation.
    Event: ${event}
    Current Score: ${score}
    Keep it in character. Examples: "You can't outrun destiny, yellow sphere!" or "Mmm, tastes like lemon."`;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        maxOutputTokens: 50,
        temperature: 0.9,
      }
    });

    // Directly access .text property as per guidelines
    return response.text || "Waka waka...";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "The ghosts are plotting in silence...";
  }
};