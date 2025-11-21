
import { GoogleGenAI } from "@google/genai";
import { Project, ChatMessage, WorkItem } from '../types';
import { SYSTEM_INSTRUCTION } from '../constants';

let aiClient: GoogleGenAI | null = null;

export const initGemini = (apiKey: string) => {
  aiClient = new GoogleGenAI({ apiKey });
};

export const analyzePortfolio = async (projects: Project[], userQuery: string): Promise<string> => {
  if (!aiClient && process.env.API_KEY) {
      aiClient = new GoogleGenAI({ apiKey: process.env.API_KEY });
  }

  if (!aiClient) {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve("I'm currently running in demo mode without an API key. If I were connected to Gemini 2.5 Flash, I would analyze your " + projects.length + " projects and tell you that Project A is over budget and Project C is running late based on the Gantt data.");
      }, 1000);
    });
  }

  try {
    const projectSummary = projects.map(p => 
      `- ${p.name}: Status ${p.status}, Budget $${p.budget}, Spent $${p.spent}, Health ${p.health}%`
    ).join('\n');

    const prompt = `
    Analyze the following portfolio data and answer the user's query.
    
    User Query: ${userQuery}
    
    Portfolio Data:
    ${projectSummary}
    `;

    const response = await aiClient.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
      }
    });

    return response.text || "Could not generate analysis.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "Error connecting to AI service. Please check your API key.";
  }
};

export const chatWithAI = async (history: ChatMessage[], newMessage: string): Promise<string> => {
   if (!aiClient && process.env.API_KEY) {
      aiClient = new GoogleGenAI({ apiKey: process.env.API_KEY });
  }

  if (!aiClient) {
    return "Demo Mode: I received your message '" + newMessage + "'. Connect an API key to get real responses.";
  }

  try {
    const response = await aiClient.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: newMessage,
       config: {
        systemInstruction: SYSTEM_INSTRUCTION,
      }
    });
    return response.text || "No response.";
  } catch (e) {
    console.error(e);
    return "Error communicating with Gemini.";
  }
};

// New function to generate work breakdown
export const generateWorkBreakdown = async (projectDescription: string): Promise<WorkItem[]> => {
    if (!aiClient && process.env.API_KEY) {
        aiClient = new GoogleGenAI({ apiKey: process.env.API_KEY });
    }

    const prompt = `
      You are an expert Agile project manager. 
      Based on the following project description, generate a hierarchical work breakdown structure in JSON format.
      
      Description: ${projectDescription}
      
      The Output must be a JSON Array of "Epic" objects.
      Each Epic object must have: title, type="Epic", state="New", and a "children" array.
      Children of Epics are "Feature" objects.
      Children of Features are "User Story" objects.
      
      Example structure:
      [
        {
          "id": "temp-1",
          "title": "Epic Title",
          "type": "Epic",
          "state": "New",
          "children": [
             { "id": "temp-2", "title": "Feature Title", "type": "Feature", "state": "New", "children": [] }
          ]
        }
      ]
      
      Only return valid JSON. Do not include markdown formatting.
    `;

    if (!aiClient) {
        // Mock Response
        return new Promise(resolve => setTimeout(() => resolve([
            {
                id: 'gen-1', title: 'AI Generated Epic: Core Infrastructure', type: 'Epic', state: 'New',
                children: [
                    { 
                        id: 'gen-1-1', title: 'Feature: Database Setup', type: 'Feature', state: 'New',
                        children: [{ id: 'gen-1-1-1', title: 'User Story: Provision SQL Server', type: 'User Story', state: 'New' }]
                    }
                ]
            },
            {
                id: 'gen-2', title: 'AI Generated Epic: Frontend UI', type: 'Epic', state: 'New',
                children: []
            }
        ]), 1500));
    }

    try {
        const response = await aiClient.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: { responseMimeType: "application/json" }
        });
        
        const text = response.text || "[]";
        // Simple clean up if markdown code blocks are included despite instructions
        const jsonStr = text.replace(/```json/g, '').replace(/```/g, '').trim();
        return JSON.parse(jsonStr);
    } catch (e) {
        console.error("AI Work Gen Error", e);
        return [];
    }
}
