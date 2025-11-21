import { ZoomLevel } from './types';

export const APP_NAME = "Roadmap-Electron";

export const ZOOM_CONFIG: Record<ZoomLevel, { pixelsPerDay: number; headerFormat: string; subHeaderFormat: string }> = {
  [ZoomLevel.Day]: { pixelsPerDay: 40, headerFormat: 'MMMM yyyy', subHeaderFormat: 'd' },
  [ZoomLevel.Week]: { pixelsPerDay: 10, headerFormat: 'MMMM yyyy', subHeaderFormat: "'W'w" },
  [ZoomLevel.Month]: { pixelsPerDay: 2, headerFormat: 'yyyy', subHeaderFormat: 'MMM' },
  [ZoomLevel.Quarter]: { pixelsPerDay: 0.5, headerFormat: 'yyyy', subHeaderFormat: "'Q'Q" },
  [ZoomLevel.Year]: { pixelsPerDay: 0.1, headerFormat: 'yyyy', subHeaderFormat: 'yyyy' },
};

export const MOCK_DELAY = 500;

export const SYSTEM_INSTRUCTION = `
You are the AI assistant for Roadmap-Electron, an enterprise portfolio planning tool.
Your role is to help project managers analyze their Gantt charts, identify financial risks, and ensure governance compliance.
You have access to project data including timelines, budgets, and health scores.
Be concise, professional, and actionable in your advice.
`;
