
import React from 'react';
import { Project } from '../../types';
import { Card } from '../UI/Card';
import { Button } from '../UI/Button';

interface GovernanceViewProps {
  projects: Project[];
}

export const GovernanceView: React.FC<GovernanceViewProps> = ({ 
  projects 
}) => {
  return (
    <div className="p-6 h-full flex flex-col">
       <div className="mb-6">
        <h1 className="text-2xl font-bold mb-2">Governance & Compliance</h1>
        <p className="text-muted text-sm">Monitor portfolio health, stage gates, and compliance risks.</p>
      </div>

      <div className="flex-1 overflow-auto custom-scrollbar">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card title="Compliance Heatmap">
                <div className="h-64 flex flex-col items-center justify-center text-muted bg-black/20 rounded">
                    <div className="grid grid-cols-3 gap-1 w-full max-w-md p-4">
                        {projects.slice(0,9).map((p, i) => (
                            <div key={i} className={`h-12 rounded flex items-center justify-center text-xs font-bold text-white ${
                                p.health > 80 ? 'bg-success' : p.health > 50 ? 'bg-warning' : 'bg-danger'
                            }`}>
                                {p.name.substring(0, 3)}
                            </div>
                        ))}
                    </div>
                    <span className="mt-2 text-xs">Portfolio RAG Status</span>
                </div>
            </Card>
            <Card title="Pending Stage Gates">
                <ul className="space-y-3">
                    {projects.slice(0, 3).map((p, i) => (
                        <li key={i} className="flex items-center justify-between p-3 bg-background rounded border border-border">
                            <div>
                                <div className="font-medium">{p.name}</div>
                                <div className="text-xs text-muted">Gate: Design Authority Approval</div>
                            </div>
                            <Button size="sm" variant="secondary">Review</Button>
                        </li>
                    ))}
                    {projects.length > 3 && (
                         <li className="text-center text-xs text-muted italic pt-2">
                             + {projects.length - 3} more pending review
                         </li>
                    )}
                </ul>
            </Card>
            
            <Card title="Risk Overview" className="md:col-span-2">
                <div className="grid grid-cols-3 gap-4 text-center">
                    <div className="p-4 bg-surface rounded border border-border">
                        <div className="text-3xl font-bold text-danger">3</div>
                        <div className="text-xs text-muted uppercase mt-1">Critical Risks</div>
                    </div>
                     <div className="p-4 bg-surface rounded border border-border">
                        <div className="text-3xl font-bold text-warning">12</div>
                        <div className="text-xs text-muted uppercase mt-1">Open Issues</div>
                    </div>
                     <div className="p-4 bg-surface rounded border border-border">
                        <div className="text-3xl font-bold text-success">94%</div>
                        <div className="text-xs text-muted uppercase mt-1">Audit Compliance</div>
                    </div>
                </div>
            </Card>
        </div>
      </div>
    </div>
  );
};
