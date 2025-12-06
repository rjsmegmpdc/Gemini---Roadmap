# Feature Specification: Gantt Roadmap Module

**Status:** Approved  
**Target Audience:** Junior Developers / Frontend Engineers  
**Component Path:** `components/Gantt/`

---

## 1. Executive Summary
The Gantt Roadmap is the central view of the Roadmap-Electron application. It visualizes high-level Projects and their internal Tasks over a timeline. It is a custom-built SVG-based engine (not a third-party library) to ensure maximum performance and specific customizability.

## 2. Core Functional Requirements

### 2.1 Timeline Rendering
- **Dual-Level Header:**
  - **Top Tier:** Shows broader time units (e.g., Years or Months depending on zoom).
  - **Bottom Tier:** Shows granular time units (e.g., Months, Weeks, Days).
- **Infinite Scroll (Virtual):** The timeline technically spans from `Today - 18 Months` to `Today + 10 Years`.
- **Today Marker:** A vertical dashed line indicating the current date.

### 2.2 Project & Task Visualization
- **Project Row:**
  - A summary container encompassing all child tasks.
  - Displays Project Name.
  - Double-clicking the project bar/label opens the **Project Detail View**.
- **Task Bars:**
  - Rendered as rounded rectangles inside the Project Row.
  - **Color Coding:**
    - Green: Completed / On Track
    - Red: At Risk
    - Blue: Active/Standard
  - **Progress Bar:** A darker/filled overlay inside the bar representing `% Complete`.

### 2.3 Navigation & Zoom
- **Panning:**
  - Users can **Right-Click and Drag** to pan the view in any direction (X and Y axes).
  - Standard scrollbars are also available.
- **Zooming:**
  - A toolbar allows switching between: `Day`, `Week`, `Month`, `Quarter`, `Year`.
  - Zooming changes the `pixelsPerDay` constant, causing a re-render of the SVG coordinates.
- **Auto-Center:** On load or zoom change, the view automatically centers on the "Today" line.

### 2.4 Interactions (Advanced)
- **Drag & Drop (Move):**
  - Users can click and drag the **center** of a task bar to move the entire task in time (Start Date and End Date shift equally).
- **Resize (Stretch):**
  - Users can click and drag the **left or right edges** of a task bar to extend or shorten the duration.
  - *Constraint:* End Date cannot be before Start Date.
- **Dependencies:**
  - Render SVG Bezier curves connecting tasks based on `task.dependencies` (array of IDs).
  - Lines should originate from the right side of the Parent and terminate at the left side of the Child.

---

## 3. Technical Implementation Guide

### 3.1 Directory Structure
```
components/Gantt/
├── GanttView.tsx        # Main container, scroll handling, coordinate system
├── TimelineHeader.tsx   # Renders the top X-axis dates
├── TaskBars.tsx         # Renders the SVG bars, labels, and handles interactions
└── DependencyLines.tsx  # Renders the SVG connector lines
```

### 3.2 Coordinate System (The "Math")
Unlike standard HTML layouts, the Gantt relies on absolute positioning within a large SVG.

**Formula to calculate X Position:**
```typescript
const x = differenceInCalendarDays(targetDate, viewStartDate) * pixelsPerDay;
```

**Formula to calculate Width:**
```typescript
const width = differenceInCalendarDays(endDate, startDate) * pixelsPerDay;
```

**Constants (`constants.ts`):**
| Zoom Level | Pixels Per Day |
|------------|----------------|
| Day        | 40             |
| Week       | 10             |
| Month      | 2              |
| Quarter    | 0.5            |
| Year       | 0.1            |

### 3.3 State Management
The `GanttView` component holds the layout state, but data mutations must bubble up to `App.tsx`.

- **Local State:** `scrollLeft`, `scrollTop`, `isDragging` (for panning).
- **Prop Callbacks:**
  - `onUpdateProject(project: Project)`: Called when a task is moved or resized.
  - `onProjectSelect(id: string)`: Called on double-click.

### 3.4 SVG Layering Order (Z-Index)
To ensure proper visuals, render SVGs in this specific order inside the parent `<svg>`:
1.  **Grid Background** (Vertical lines for days/weeks)
2.  **Dependency Lines** (So they appear *behind* bars)
3.  **Task Bars** (The interactive elements)
4.  **Project Labels** (Text overlay)
5.  **Today Line** (Always on top)

---

## 4. Acceptance Criteria for Junior Devs

1.  **Rendering:** The Gantt loads with sample data. Projects are stacked vertically. Time moves left-to-right.
2.  **Math Check:** A 10-day task at "Week" zoom (10px/day) must be exactly 100px wide.
3.  **Interaction:**
    - Right-click drag moves the canvas.
    - Double-left-click logs the project ID or opens the modal.
4.  **Performance:**
    - The scroll event must not feel "laggy".
    - Use `requestAnimationFrame` if adding custom scroll logic (though native scroll is preferred).
5.  **Responsiveness:** Resizing the window should not break the coordinate alignment.

## 5. Mock Data Setup
Use `services/mockData.ts` to generate:
- 15 Projects.
- Random Start/End dates within the +/- 1 year range.
- Random dependencies (e.g., Task B depends on Task A) to test line rendering.

---

## 6. Future Improvements (Out of Scope for V1)
- Critical Path highlighting.
- Creating new dependencies via drag-and-drop.
- Multi-select tasks.
