
import { GoogleGenAI, Type } from "@google/genai";
import { Project, ChatMessage, WorkItem } from '../types';
import { SYSTEM_INSTRUCTION } from '../constants';

let aiClient: GoogleGenAI | null = null;

const getClient = () => {
    if (!aiClient && process.env.API_KEY) {
        aiClient = new GoogleGenAI({ apiKey: process.env.API_KEY });
    }
    return aiClient;
};

export const analyzePortfolio = async (projects: Project[], userQuery: string): Promise<string> => {
  const client = getClient();
  if (!client) return "AI is in demo mode. Connect an API key for deep analysis.";

  try {
    const context = projects.map(p => ({
        name: p.name,
        status: p.status,
        budget: p.budget,
        spent: p.spent,
        health: p.health,
        tasks: p.tasks.length,
        duration: Math.ceil((new Date(p.endDate).getTime() - new Date(p.startDate).getTime()) / (1000 * 60 * 60 * 24))
    }));

    const response = await client.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `User Query: ${userQuery}\n\nPortfolio JSON: ${JSON.stringify(context)}`,
      config: { systemInstruction: SYSTEM_INSTRUCTION }
    });

    return response.text || "No analysis available.";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "The AI is currently resting. Please check your connectivity.";
  }
};

export const chatWithAI = async (projects: Project[], history: ChatMessage[], newMessage: string): Promise<string> => {
  const client = getClient();
  if (!client) return "Demo Mode: I see you said '" + newMessage + "'. Connect an API key for a real response.";

  try {
    const summary = projects.map(p => `${p.name} ($${p.budget} budget, ${p.health}% health)`).join(', ');
    const systemPrompt = `${SYSTEM_INSTRUCTION}\n\nCurrent Portfolio State: ${summary}`;

    const response = await client.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: newMessage,
      config: { systemInstruction: systemPrompt }
    });
    return response.text || "No response.";
  } catch (e) {
    return "Error communicating with Gemini.";
  }
};

export const generateWorkBreakdown = async (projectDescription: string): Promise<WorkItem[]> => {
    const client = getClient();
    if (!client) {
        return [
            { id: 'm1', title: 'Phase 1: Setup', type: 'Epic', state: 'New', children: [] },
            { id: 'm2', title: 'Phase 2: Execution', type: 'Epic', state: 'New', children: [] }
        ];
    }

    try {
        const response = await client.models.generateContent({
            model: 'gemini-3-pro-preview',
            contents: `Generate a WBS for: ${projectDescription}`,
            config: { 
              responseMimeType: "application/json",
              responseSchema: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    type: { type: Type.STRING },
                    state: { type: Type.STRING },
                    children: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          title: { type: Type.STRING },
                          type: { type: Type.STRING },
                          state: { type: Type.STRING },
                          children: {
                            type: Type.ARRAY,
                            items: {
                              type: Type.OBJECT,
                              properties: {
                                title: { type: Type.STRING },
                                type: { type: Type.STRING },
                                state: { type: Type.STRING }
                              }
                            }
                          }
                        }
                      }
                    }
                  }
                }
              }
            }
        });
        return JSON.parse(response.text || "[]");
    } catch (e) {
        console.error("AI Gen Error", e);
        return [];
    }
};
