import React, { useState, useRef, useEffect } from 'react';
import { Project, ZoomLevel } from '../../types';
import { ZOOM_CONFIG } from '../../constants';
import { TimelineHeader } from './TimelineHeader';
import { TaskBars } from './TaskBars';
import { addYears, subMonths, differenceInCalendarDays } from 'date-fns';

interface GanttViewProps {
  projects: Project[];
  zoomLevel: ZoomLevel;
  onProjectSelect: (id: string) => void;
}

export const GanttView: React.FC<GanttViewProps> = ({ projects, zoomLevel, onProjectSelect }) => {
  // Time scale: 18 months back, 10 years forward
  const [viewStart] = useState(() => subMonths(new Date(), 18));
  const [viewEnd] = useState(() => addYears(new Date(), 10));
  
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  
  // Refs for Right-Click Drag
  const isDragging = useRef(false);
  const startX = useRef(0);
  const startY = useRef(0);
  const scrollLeftStart = useRef(0);
  const scrollTopStart = useRef(0);
  
  const pixelsPerDay = ZOOM_CONFIG[zoomLevel].pixelsPerDay;
  const ROW_HEIGHT = 40;
  
  // Calculate total height
  const totalRows = projects.reduce((acc, p) => acc + 1 + p.tasks.length, 0);
  const totalHeight = totalRows * ROW_HEIGHT;

  // Mouse Handlers for Panning
  const handleMouseDown = (e: React.MouseEvent) => {
    // Right click is button 2
    if (e.button === 2 && scrollContainerRef.current) {
      e.preventDefault(); // Prevent context menu immediately
      isDragging.current = true;
      startX.current = e.pageX;
      startY.current = e.pageY;
      scrollLeftStart.current = scrollContainerRef.current.scrollLeft;
      scrollTopStart.current = scrollContainerRef.current.scrollTop;
      scrollContainerRef.current.style.cursor = 'grabbing';
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isDragging.current && scrollContainerRef.current) {
      e.preventDefault();
      const dx = e.pageX - startX.current;
      const dy = e.pageY - startY.current;
      scrollContainerRef.current.scrollLeft = scrollLeftStart.current - dx;
      scrollContainerRef.current.scrollTop = scrollTopStart.current - dy;
    }
  };

  const handleMouseUp = () => {
    if (isDragging.current && scrollContainerRef.current) {
      isDragging.current = false;
      scrollContainerRef.current.style.cursor = 'default';
    }
  };

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault(); // Prevent native browser context menu
  };

  const handleWheel = (e: React.WheelEvent) => {
    if (e.shiftKey) {
      // Horizontal scroll handled natively by overflow-auto
      return;
    }
  };

  // Auto-center today on mount or zoom change
  useEffect(() => {
    if (scrollContainerRef.current) {
      const today = new Date();
      // Calculate position of Today
      const daysFromStart = differenceInCalendarDays(today, viewStart);
      const todayX = daysFromStart * pixelsPerDay;
      
      // Center the view
      scrollContainerRef.current.scrollLeft = todayX - (scrollContainerRef.current.clientWidth / 2);
    }
  }, [pixelsPerDay, viewStart]);

  return (
    <div className="flex flex-col h-full bg-background overflow-hidden">
      <div 
        className="flex-1 overflow-auto relative custom-scrollbar select-none" 
        ref={scrollContainerRef}
        onWheel={handleWheel}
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
            {/* Grid Background Rows */}
            {Array.from({ length: totalRows }).map((_, i) => (
              <div 
                key={i} 
                className="w-full border-b border-border" 
                style={{ height: ROW_HEIGHT, backgroundColor: i % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.01)' }} 
              />
            ))}
            
            {/* Vertical Day Lines - Optimized with repeating gradient */}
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

            {/* Bars */}
            <TaskBars 
              projects={projects} 
              startDate={viewStart} 
              pixelsPerDay={pixelsPerDay} 
              rowHeight={ROW_HEIGHT}
              headerHeight={0}
              onProjectDoubleClick={onProjectSelect}
            />
          </div>
        </div>
      </div>
    </div>
  );
};