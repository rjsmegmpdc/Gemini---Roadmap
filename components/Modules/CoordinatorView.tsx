
import React from 'react';
import { Project } from '../../types';
import { Card } from '../UI/Card';
import { Button } from '../UI/Button';

interface CoordinatorViewProps {
  projects: Project[];
  onToggleArchive: (id: string) => void;
  onDelete: (id: string) => void;
  onOpenProject: (id: string) => void;
}

export const CoordinatorView: React.FC<CoordinatorViewProps> = ({ projects, onToggleArchive, onDelete, onOpenProject }) => {
  const formatCurrency = (val: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);

  return (
    <div className="p-6 grid gap-6 grid-cols-1 lg:grid-cols-3">
      <Card className="lg:col-span-3" title="Financial Overview">
        <div className="grid grid-cols-4 gap-4 mb-6">
            <div className="p-4 bg-surface rounded border border-border">
                <div className="text-muted text-sm">Total Portfolio Value</div>
                <div className="text-2xl font-bold text-primary">
                    {formatCurrency(projects.reduce((acc, p) => acc + p.budget, 0))}
                </div>
            </div>
            <div className="p-4 bg-surface rounded border border-border">
                <div className="text-muted text-sm">Total Spend</div>
                <div className="text-2xl font-bold text-warning">
                    {formatCurrency(projects.reduce((acc, p) => acc + p.spent, 0))}
                </div>
            </div>
            <div className="p-4 bg-surface rounded border border-border">
                <div className="text-muted text-sm">Remaining Budget</div>
                <div className="text-2xl font-bold text-success">
                    {formatCurrency(projects.reduce((acc, p) => acc + (p.budget - p.spent), 0))}
                </div>
            </div>
             <div className="p-4 bg-surface rounded border border-border">
                <div className="text-muted text-sm">Burn Rate (Avg)</div>
                <div className="text-2xl font-bold text-danger">
                    $42k / month
                </div>
            </div>
        </div>
      </Card>

      <Card className="lg:col-span-3" title="Project Financial Detail & Management">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border text-muted">
                <th className="p-3 font-medium">Project Name</th>
                <th className="p-3 font-medium">Owner</th>
                <th className="p-3 font-medium text-right">Budget</th>
                <th className="p-3 font-medium text-right">Actuals</th>
                <th className="p-3 font-medium text-right">Variance</th>
                <th className="p-3 font-medium text-center">Status</th>
                <th className="p-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {projects.map(p => (
                <tr key={p.id} className={`border-b border-border hover:bg-white/5 ${p.isArchived ? 'opacity-50 bg-surface/50' : ''}`}>
                  <td className="p-3 font-medium">
                    {p.name}
                    {p.isArchived && <span className="ml-2 text-xs text-muted italic">(Archived)</span>}
                  </td>
                  <td className="p-3 text-muted">{p.owner}</td>
                  <td className="p-3 text-right">{formatCurrency(p.budget)}</td>
                  <td className="p-3 text-right">{formatCurrency(p.spent)}</td>
                  <td className={`p-3 text-right ${p.spent > p.budget ? 'text-danger' : 'text-success'}`}>
                    {((p.spent / (p.budget || 1)) * 100).toFixed(1)}%
                  </td>
                   <td className="p-3 text-center">
                    <span className={`px-2 py-1 rounded-full text-xs ${
                        p.status === 'Active' ? 'bg-success/20 text-success' :
                        p.status === 'At Risk' ? 'bg-danger/20 text-danger' :
                        'bg-secondary/20 text-secondary'
                    }`}>
                        {p.status}
                    </span>
                  </td>
                  <td className="p-3 text-right">
                    <div className="flex justify-end gap-2">
                        <Button 
                            size="sm" 
                            variant="primary" 
                            onClick={() => onOpenProject(p.id)}
                        >
                            Open
                        </Button>
                        <Button 
                            size="sm" 
                            variant="secondary" 
                            onClick={() => onToggleArchive(p.id)}
                            title={p.isArchived ? "Unarchive Project" : "Archive Project"}
                        >
                            {p.isArchived ? "Unarchive" : "Archive"}
                        </Button>
                        <Button 
                            size="sm" 
                            variant="danger" 
                            onClick={() => {
                                if(confirm('Are you sure you want to permanently delete this project?')) {
                                    onDelete(p.id);
                                }
                            }}
                            title="Delete Permanently"
                        >
                            Delete
                        </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};
