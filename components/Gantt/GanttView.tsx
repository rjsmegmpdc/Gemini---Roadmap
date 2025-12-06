
import React, { useState, useRef, useEffect } from 'react';
import { Project, ZoomLevel, Task } from '../../types';
import { ZOOM_CONFIG } from '../../constants';
import { TimelineHeader } from './TimelineHeader';
import { TaskBars } from './TaskBars';
import { DependencyLines } from './DependencyLines';
import { addYears, subMonths, differenceInCalendarDays, addDays } from 'date-fns';

interface GanttViewProps {
  projects: Project[];
  zoomLevel: ZoomLevel;
  onProjectSelect: (id: string) => void;
  onUpdateProject?: (project: Project) => void;
}

interface DragState {
    type: 'move' | 'resize-left' | 'resize-right';
    task: Task;
    project: Project;
    initialX: number;
    initialStartDate: Date;
    initialEndDate: Date;
}

export const GanttView: React.FC<GanttViewProps> = ({ projects, zoomLevel, onProjectSelect, onUpdateProject }) => {
  const [viewStart] = useState(() => subMonths(new Date(), 18));
  const [viewEnd] = useState(() => addYears(new Date(), 10));
  
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  
  // Panning Refs
  const isPanning = useRef(false);
  const startPanX = useRef(0);
  const startPanY = useRef(0);
  const scrollLeftStart = useRef(0);
  const scrollTopStart = useRef(0);
  
  // Task Dragging State
  const [dragState, setDragState] = useState<DragState | null>(null);

  const pixelsPerDay = ZOOM_CONFIG[zoomLevel].pixelsPerDay;
  const ROW_HEIGHT = 40;
  
  const totalRows = projects.reduce((acc, p) => acc + 1 + p.tasks.length, 0);
  const totalHeight = totalRows * ROW_HEIGHT;

  // --- Task Interaction Handlers ---

  const handleTaskMouseDown = (e: React.MouseEvent, task: Task, project: Project, action: 'move' | 'resize-left' | 'resize-right') => {
      setDragState({
          type: action,
          task,
          project,
          initialX: e.clientX,
          initialStartDate: new Date(task.startDate),
          initialEndDate: new Date(task.endDate)
      });
  };

  // --- Global Mouse Handlers (Window level for drag) ---
  
  useEffect(() => {
    const handleWindowMouseMove = (e: MouseEvent) => {
        if (!dragState || !onUpdateProject) return;

        const deltaPixels = e.clientX - dragState.initialX;
        const deltaDays = Math.round(deltaPixels / pixelsPerDay);
        
        if (deltaDays === 0) return;

        let newStart = new Date(dragState.initialStartDate);
        let newEnd = new Date(dragState.initialEndDate);

        if (dragState.type === 'move') {
            newStart = addDays(dragState.initialStartDate, deltaDays);
            newEnd = addDays(dragState.initialEndDate, deltaDays);
        } else if (dragState.type === 'resize-left') {
            newStart = addDays(dragState.initialStartDate, deltaDays);
            // Constraint: Start cannot pass End
            if (newStart >= newEnd) newStart = addDays(newEnd, -1);
        } else if (dragState.type === 'resize-right') {
            newEnd = addDays(dragState.initialEndDate, deltaDays);
             // Constraint: End cannot be before Start
            if (newEnd <= newStart) newEnd = addDays(newStart, 1);
        }

        // Optimistic UI Update
        const updatedTask = { ...dragState.task, startDate: newStart, endDate: newEnd };
        const updatedProject = {
            ...dragState.project,
            tasks: dragState.project.tasks.map(t => t.id === updatedTask.id ? updatedTask : t)
        };
        
        onUpdateProject(updatedProject);
    };

    const handleWindowMouseUp = () => {
        if (dragState) {
            setDragState(null);
        }
    };

    if (dragState) {
        window.addEventListener('mousemove', handleWindowMouseMove);
        window.addEventListener('mouseup', handleWindowMouseUp);
    }

    return () => {
        window.removeEventListener('mousemove', handleWindowMouseMove);
        window.removeEventListener('mouseup', handleWindowMouseUp);
    };
  }, [dragState, pixelsPerDay, onUpdateProject]);


  // --- Panning Handlers ---

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button === 2 && scrollContainerRef.current) {
      e.preventDefault(); 
      isPanning.current = true;
      startPanX.current = e.pageX;
      startPanY.current = e.pageY;
      scrollLeftStart.current = scrollContainerRef.current.scrollLeft;
      scrollTopStart.current = scrollContainerRef.current.scrollTop;
      scrollContainerRef.current.style.cursor = 'grabbing';
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isPanning.current && scrollContainerRef.current) {
      e.preventDefault();
      const dx = e.pageX - startPanX.current;
      const dy = e.pageY - startPanY.current;
      scrollContainerRef.current.scrollLeft = scrollLeftStart.current - dx;
      scrollContainerRef.current.scrollTop = scrollTopStart.current - dy;
    }
  };

  const handleMouseUp = () => {
    if (isPanning.current && scrollContainerRef.current) {
      isPanning.current = false;
      scrollContainerRef.current.style.cursor = 'default';
    }
  };

  const handleContextMenu = (e: React.MouseEvent) => e.preventDefault();

  // Auto-center on load
  useEffect(() => {
    if (scrollContainerRef.current) {
      const today = new Date();
      const daysFromStart = differenceInCalendarDays(today, viewStart);
      const todayX = daysFromStart * pixelsPerDay;
      scrollContainerRef.current.scrollLeft = todayX - (scrollContainerRef.current.clientWidth / 2);
    }
  }, [pixelsPerDay, viewStart]);

  return (
    <div className="flex flex-col h-full bg-background overflow-hidden">
      <div 
        className="flex-1 overflow-auto relative custom-scrollbar select-none" 
        ref={scrollContainerRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onContextMenu={handleContextMenu}
      >
        <div className="relative min-w-full" style={{ width: 'max-content' }}>
          <div className="sticky top-0 z-20">
            <TimelineHeader 
              startDate={viewStart} 
              endDate={viewEnd} 
              zoomLevel={zoomLevel} 
              pixelsPerDay={pixelsPerDay} 
            />
          </div>
          
          <div className="relative" style={{ height: totalHeight }}>
            {/* Grid Rows */}
            {Array.from({ length: totalRows }).map((_, i) => (
              <div 
                key={i} 
                className="w-full border-b border-border" 
                style={{ height: ROW_HEIGHT, backgroundColor: i % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.01)' }} 
              />
            ))}
            
            {/* Vertical Day Lines */}
            <div className="absolute top-0 left-0 w-full h-full pointer-events-none flex">
                 <div 
                    style={{ 
                        width: '100%', 
                        height: '100%', 
                        backgroundImage: `linear-gradient(to right, var(--color-border) 1px, transparent 1px)`,
                        backgroundSize: `${pixelsPerDay * (zoomLevel === ZoomLevel.Week ? 7 : 1)}px 100%`,
                        opacity: 0.1
                    }} 
                 />
            </div>

            <DependencyLines 
                projects={projects}
                startDate={viewStart}
                pixelsPerDay={pixelsPerDay}
                rowHeight={ROW_HEIGHT}
                headerHeight={0}
            />

            <TaskBars 
              projects={projects} 
              startDate={viewStart} 
              pixelsPerDay={pixelsPerDay} 
              rowHeight={ROW_HEIGHT}
              headerHeight={0}
              onProjectDoubleClick={onProjectSelect}
              onTaskMouseDown={handleTaskMouseDown}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
