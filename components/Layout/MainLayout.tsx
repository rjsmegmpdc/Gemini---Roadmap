
import React from 'react';
import { ViewMode } from '../../types';
import { Button } from '../UI/Button';

interface MainLayoutProps {
  currentView: ViewMode;
  onViewChange: (view: ViewMode) => void;
  children: React.ReactNode;
  sidebar: React.ReactNode;
  infoPane: React.ReactNode;
}

export const MainLayout: React.FC<MainLayoutProps> = ({ currentView, onViewChange, children, sidebar, infoPane }) => {
  return (
    <div className="flex h-screen w-screen bg-background text-text overflow-hidden">
      {/* Sidebar */}
      <div className="w-64 flex-shrink-0 bg-surface border-r border-border flex flex-col">
        <div className="p-4 font-bold text-xl tracking-tight text-primary flex items-center gap-2">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
            Roadmap
        </div>
        <nav className="flex-1 px-2 py-4 space-y-1">
            {[
                { id: ViewMode.Roadmap, icon: '📅', label: 'Gantt Roadmap' },
                { id: ViewMode.Coordinator, icon: '💰', label: 'Financials' },
                { id: ViewMode.Resources, icon: '👥', label: 'Resources' },
                { id: ViewMode.Reporting, icon: '📊', label: 'Stakeholder Report' },
                { id: ViewMode.Governance, icon: '⚖️', label: 'Governance' },
                { id: ViewMode.Settings, icon: '⚙️', label: 'Settings' },
            ].map(item => (
                <button
                    key={item.id}
                    onClick={() => onViewChange(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                        currentView === item.id 
                        ? 'bg-primary text-white' 
                        : 'text-muted hover:bg-gray-800 hover:text-text'
                    }`}
                >
                    <span>{item.icon}</span>
                    {item.label}
                </button>
            ))}
        </nav>
        <div className="p-4 border-t border-border">
            {sidebar}
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 bg-background relative">
         {children}
      </main>

      {/* InfoPane / AI Panel */}
      <div className="flex-shrink-0 bg-surface border-l border-border z-30 shadow-xl">
        {infoPane}
      </div>
    </div>
  );
};
