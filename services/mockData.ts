
import { Project, Task, Person, WorkItem, ResourceAllocation } from '../types';

const generateRandomDate = (start: Date, end: Date) => {
  return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
};

const addDays = (date: Date, days: number) => {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
};

export const generatePeople = (): Person[] => {
  const roles = ['Project Manager', 'Developer', 'Architect', 'Business Analyst', 'QA', 'Governance Lead'] as const;
  const names = ['Alice Johnson', 'Bob Smith', 'Charlie Davis', 'Diana Prince', 'Ethan Hunt', 'Fiona Gallagher', 'Greg House', 'Hannah Abbott'];
  
  return names.map((name, i) => ({
    id: `person-${i}`,
    name,
    email: `${name.toLowerCase().replace(' ', '.')}@enterprise.com`,
    phone: `+1 (555) 010-${1000 + i}`,
    role: roles[i % roles.length],
    dailyRate: 800 + (Math.random() * 600),
    availability: Math.random() > 0.2 ? 100 : 50,
    avatarInitials: name.split(' ').map(n => n[0]).join(''),
    department: i % 2 === 0 ? 'Engineering' : 'Product Management',
  }));
};

const generateWorkItems = (startId: number): WorkItem[] => {
  const items: WorkItem[] = [];
  let idCounter = startId;

  // Create 1-2 Epics
  const epicCount = Math.floor(Math.random() * 2) + 1;
  for (let i = 0; i < epicCount; i++) {
    const epicId = `ep-${idCounter++}`;
    const epic: WorkItem = {
      id: epicId,
      adoId: Math.floor(Math.random() * 90000) + 10000 + "",
      title: `Epic: ${['Cloud Migration', 'Mobile App Revamp', 'Data Warehouse', 'Security Audit'][Math.floor(Math.random() * 4)]}`,
      type: 'Epic',
      state: 'Active',
      children: []
    };

    // Create Features
    const featureCount = Math.floor(Math.random() * 3) + 1;
    for (let j = 0; j < featureCount; j++) {
      const featId = `ft-${idCounter++}`;
      const feature: WorkItem = {
        id: featId,
        parentId: epicId,
        adoId: Math.floor(Math.random() * 90000) + 10000 + "",
        title: `Feature: ${['Authentication', 'Reporting', 'API Gateway', 'UI Components'][Math.floor(Math.random() * 4)]}`,
        type: 'Feature',
        state: Math.random() > 0.5 ? 'Active' : 'New',
        estimatedEffort: Math.floor(Math.random() * 100) + 20, // Feature Estimate
        children: []
      };

      // Create Stories
      const storyCount = Math.floor(Math.random() * 4) + 1;
      for (let k = 0; k < storyCount; k++) {
        const story: WorkItem = {
          id: `st-${idCounter++}`,
          parentId: featId,
          adoId: Math.floor(Math.random() * 90000) + 10000 + "",
          title: `User Story: As a user I want to ${['login', 'export PDF', 'filter data', 'reset password'][Math.floor(Math.random() * 4)]}...`,
          type: 'User Story',
          state: Math.random() > 0.3 ? 'Active' : 'Closed',
          actualEffort: Math.floor(Math.random() * 20), // Story Actuals
        };
        feature.children?.push(story);
      }
      epic.children?.push(feature);
    }
    items.push(epic);
  }
  return items;
};

export const generateProjects = (count: number): Project[] => {
  const projects: Project[] = [];
  const now = new Date();
  const yearStart = new Date(now.getFullYear(), 0, 1);

  const people = generatePeople(); // Just to pick IDs

  for (let i = 0; i < count; i++) {
    const startDate = generateRandomDate(yearStart, addDays(yearStart, 180));
    const duration = Math.floor(Math.random() * 180) + 30;
    const endDate = addDays(startDate, duration);
    const projectId = `proj-${i + 1}`;

    // Generate Tasks (Gantt)
    const tasks: Task[] = [];
    const taskCount = Math.floor(Math.random() * 5) + 3;
    let currentTaskStart = startDate;
    for (let j = 0; j < taskCount; j++) {
      const taskDuration = Math.floor(duration / taskCount);
      const taskEnd = addDays(currentTaskStart, taskDuration);
      
      const taskId = `task-${i}-${j}`;
      // Add dependency to previous task
      const dependencies = j > 0 ? [`task-${i}-${j-1}`] : [];

      tasks.push({
        id: taskId,
        projectId,
        name: `Phase ${j + 1}: ${['Analysis', 'Design', 'Dev', 'QA', 'Deploy'][j % 5]}`,
        startDate: currentTaskStart,
        endDate: taskEnd,
        percentComplete: Math.random() > 0.5 ? Math.floor(Math.random() * 100) : 0,
        dependencies
      });
      currentTaskStart = taskEnd;
    }

    // Generate Allocations
    const allocations: ResourceAllocation[] = [];
    const allocCount = Math.floor(Math.random() * 3) + 1;
    for (let m = 0; m < allocCount; m++) {
      allocations.push({
        projectId,
        personId: people[m % people.length].id,
        percentage: 50,
        type: Math.random() > 0.3 ? 'CAPEX' : 'OPEX',
        startDate,
        endDate
      });
    }

    projects.push({
      id: projectId,
      name: `Enterprise Initiative ${String.fromCharCode(65 + i)}`,
      description: 'A strategic initiative to improve operational efficiency through digital transformation and automation.',
      status: Math.random() > 0.8 ? 'At Risk' : (Math.random() > 0.5 ? 'Active' : 'Planned'),
      startDate,
      endDate,
      budget: Math.floor(Math.random() * 1000000) + 50000,
      spent: Math.floor(Math.random() * 500000),
      tasks,
      owner: people[i % people.length].name,
      health: Math.floor(Math.random() * 100),
      isArchived: false,
      allocations,
      workItems: generateWorkItems(i * 100),
    });
  }
  return projects;
};
