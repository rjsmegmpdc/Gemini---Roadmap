import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  title?: string;
  actions?: React.ReactNode;
}

export const Card: React.FC<CardProps> = ({ children, className = '', title, actions }) => {
  return (
    <div className={`bg-surface border border-border rounded-lg shadow-sm overflow-hidden ${className}`}>
      {(title || actions) && (
        <div className="px-4 py-3 border-b border-border flex justify-between items-center bg-opacity-50 bg-gray-900">
          {title && <h3 className="font-semibold text-text">{title}</h3>}
          {actions && <div className="flex gap-2">{actions}</div>}
        </div>
      )}
      <div className="p-4">
        {children}
      </div>
    </div>
  );
};