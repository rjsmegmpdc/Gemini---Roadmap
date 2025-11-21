import React from 'react';
import { Task, Project } from '../../types';
import { differenceInCalendarDays } from 'date-fns';

interface TaskBarsProps {
  projects: Project[];
  startDate: Date;
  pixelsPerDay: number;
  rowHeight: number;
  headerHeight: number;
  onProjectDoubleClick: (id: string) => void;
}

export const TaskBars: React.FC<TaskBarsProps> = ({ projects, startDate, pixelsPerDay, rowHeight, headerHeight, onProjectDoubleClick }) => {
  const getX = (date: Date) => {
    const diff = differenceInCalendarDays(date, startDate);
    return diff * pixelsPerDay;
  };

  const getWidth = (start: Date, end: Date) => {
    const diff = differenceInCalendarDays(end, start);
    return Math.max(diff * pixelsPerDay, 2); // Min width 2px
  };

  let currentRow = 0;

  return (
    <svg className="absolute top-0 left-0 w-full h-full" style={{ top: headerHeight }}>
      {projects.map((project) => {
        const projectY = currentRow * rowHeight;
        
        // Project Summary Bar
        const projStart = getX(project.startDate);
        const projWidth = getWidth(project.startDate, project.endDate);
        
        const projectBar = (
          <g key={project.id} onDoubleClick={() => onProjectDoubleClick(project.id)} className="cursor-pointer hover:opacity-90 transition-opacity">
            {/* Project Group Background - Clickable Area */}
            <rect 
                x={0} 
                y={projectY} 
                width="100%" 
                height={rowHeight * (project.tasks.length + 1)} 
                fill={currentRow % 2 === 0 ? 'rgba(255,255,255,0.02)' : 'transparent'} 
            />
            
            {/* Summary Bar */}
            <path 
              d={`M${projStart},${projectY + 8} h${projWidth} v12 h-${projWidth} z`} 
              fill="var(--color-secondary)" 
              className="opacity-80"
            />
            {/* End caps for summary */}
            <path d={`M${projStart},${projectY + 8} v12`} stroke="var(--color-text)" strokeWidth="2" />
            <path d={`M${projStart + projWidth},${projectY + 8} v12`} stroke="var(--color-text)" strokeWidth="2" />
            
            {/* Label for Project */}
            <text
                x={Math.max(projStart, 10)} 
                y={projectY + 18}
                fill="var(--color-text)"
                fontSize="11"
                fontWeight="bold"
                className="pointer-events-none"
            >
                {project.name}
            </text>
          </g>
        );

        currentRow++; // Move past project header row

        const taskBars = project.tasks.map((task) => {
          const taskX = getX(task.startDate);
          const taskW = getWidth(task.startDate, task.endDate);
          const taskY = currentRow * rowHeight + 8; // Vertical centering
          const barHeight = rowHeight - 16;

          const barColor = project.status === 'At Risk' ? 'var(--color-danger)' : 
                           project.status === 'Completed' ? 'var(--color-success)' : 'var(--color-primary)';

          currentRow++;
          
          return (
            <g key={task.id} className="group">
               {/* Task Bar */}
              <rect
                x={taskX}
                y={taskY}
                width={taskW}
                height={barHeight}
                rx={4}
                fill={barColor}
                className="cursor-pointer hover:opacity-80 transition-opacity"
                onDoubleClick={(e) => {
                    e.stopPropagation();
                    onProjectDoubleClick(project.id);
                }}
              />
              {/* Progress Fill */}
              <rect
                x={taskX}
                y={taskY}
                width={taskW * (task.percentComplete / 100)}
                height={barHeight}
                rx={4}
                fill="rgba(255,255,255,0.3)"
                className="pointer-events-none"
              />
              {/* Label */}
              <text 
                x={taskX + taskW + 8} 
                y={taskY + 14} 
                fill="var(--color-text)" 
                fontSize="10" 
                className="opacity-0 group-hover:opacity-100 transition-opacity select-none pointer-events-none"
              >
                {task.name} ({task.percentComplete}%)
              </text>
            </g>
          );
        });

        return (
          <React.Fragment key={project.id}>
            {projectBar}
            {taskBars}
          </React.Fragment>
        );
      })}
      
      {/* Today Line */}
      <line 
        x1={getX(new Date())} 
        y1={0} 
        x2={getX(new Date())} 
        y2="100%" 
        stroke="var(--color-warning)" 
        strokeWidth="2" 
        strokeDasharray="4 4"
      />
    </svg>
  );
};