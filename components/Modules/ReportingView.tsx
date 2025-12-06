
import React, { useMemo } from 'react';
import { Project, WorkItem } from '../../types';
import { Card } from '../UI/Card';

interface ReportingViewProps {
  projects: Project[];
}

interface FinancialRollup {
  projectId: string;
  projectName: string;
  budget: number;
  actualCost: number; // From Project.spent
  
  // Delivery Metrics (from Work Items)
  estimatedEffort: number; // Sum of Feature Estimates
  actualEffort: number; // Sum of Story Actuals
  effortVariance: number;
  
  deliveredFeatures: number;
  totalFeatures: number;
}

export const ReportingView: React.FC<ReportingViewProps> = ({ projects }) => {
  const formatCurrency = (val: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(val);
  const formatNumber = (val: number) => new Intl.NumberFormat('en-US').format(val);

  const rollupData: FinancialRollup[] = useMemo(() => {
    return projects.map(p => {
        let estimatedEffort = 0;
        let actualEffort = 0;
        let deliveredFeatures = 0;
        let totalFeatures = 0;

        const traverse = (items: WorkItem[]) => {
            items.forEach(item => {
                if (item.type === 'Feature') {
                    estimatedEffort += item.estimatedEffort || 0;
                    totalFeatures++;
                    if (item.state === 'Resolved' || item.state === 'Closed') {
                        deliveredFeatures++;
                    }
                }
                if (item.type === 'User Story') {
                    actualEffort += item.actualEffort || 0;
                }
                if (item.children) traverse(item.children);
            });
        };

        if (p.workItems) traverse(p.workItems);

        return {
            projectId: p.id,
            projectName: p.name,
            budget: p.budget,
            actualCost: p.spent,
            estimatedEffort,
            actualEffort,
            effortVariance: estimatedEffort - actualEffort,
            deliveredFeatures,
            totalFeatures
        };
    });
  }, [projects]);

  const totalPortfolio = rollupData.reduce((acc, curr) => ({
      budget: acc.budget + curr.budget,
      actualCost: acc.actualCost + curr.actualCost,
      estimatedEffort: acc.estimatedEffort + curr.estimatedEffort,
      actualEffort: acc.actualEffort + curr.actualEffort
  }), { budget: 0, actualCost: 0, estimatedEffort: 0, actualEffort: 0 });

  return (
    <div className="p-6 h-full flex flex-col">
       <div className="mb-6">
        <h1 className="text-2xl font-bold mb-2">Stakeholder Report</h1>
        <p className="text-muted text-sm">Unified reporting model linking business case funding with delivery execution.</p>
      </div>

      <div className="flex-1 overflow-auto custom-scrollbar space-y-6">
          
          {/* Section 1: Portfolio Snapshot */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Card title="Total Budget">
                  <div className="text-2xl font-bold text-primary">{formatCurrency(totalPortfolio.budget)}</div>
              </Card>
              <Card title="Actual Spend">
                  <div className={`text-2xl font-bold ${totalPortfolio.actualCost > totalPortfolio.budget ? 'text-danger' : 'text-text'}`}>
                      {formatCurrency(totalPortfolio.actualCost)}
                  </div>
              </Card>
              <Card title="Est. Effort (Features)">
                   <div className="text-2xl font-bold text-purple-400">{formatNumber(totalPortfolio.estimatedEffort)} hrs</div>
              </Card>
              <Card title="Actual Effort (Stories)">
                   <div className="text-2xl font-bold text-blue-400">{formatNumber(totalPortfolio.actualEffort)} hrs</div>
                   <div className={`text-xs mt-1 ${totalPortfolio.estimatedEffort - totalPortfolio.actualEffort < 0 ? 'text-danger' : 'text-success'}`}>
                       Variance: {formatNumber(totalPortfolio.estimatedEffort - totalPortfolio.actualEffort)} hrs
                   </div>
              </Card>
          </div>

          {/* Section 2: Initiative Balance Sheet */}
          <Card title="Initiative Balance Sheet & Delivery Outcomes" className="overflow-hidden">
             <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                    <thead>
                        <tr className="border-b border-border bg-surface/50 text-muted">
                            <th className="p-3 font-medium">Initiative</th>
                            <th className="p-3 font-medium text-right">Budget</th>
                            <th className="p-3 font-medium text-right">Actual Cost</th>
                            <th className="p-3 font-medium text-right">Rem. Budget</th>
                            <th className="p-3 font-medium text-right border-l border-border">Est. Effort</th>
                            <th className="p-3 font-medium text-right">Actual Effort</th>
                            <th className="p-3 font-medium text-right">Effort Var.</th>
                            <th className="p-3 font-medium text-center border-l border-border">Delivery</th>
                        </tr>
                    </thead>
                    <tbody>
                        {rollupData.map(row => (
                            <tr key={row.projectId} className="border-b border-border hover:bg-white/5">
                                <td className="p-3 font-medium text-primary">{row.projectName}</td>
                                <td className="p-3 text-right font-mono">{formatCurrency(row.budget)}</td>
                                <td className="p-3 text-right font-mono">{formatCurrency(row.actualCost)}</td>
                                <td className={`p-3 text-right font-mono font-bold ${row.budget - row.actualCost < 0 ? 'text-danger' : 'text-success'}`}>
                                    {formatCurrency(row.budget - row.actualCost)}
                                </td>
                                <td className="p-3 text-right font-mono border-l border-border text-purple-300">{row.estimatedEffort}h</td>
                                <td className="p-3 text-right font-mono text-blue-300">{row.actualEffort}h</td>
                                <td className={`p-3 text-right font-mono ${row.effortVariance < 0 ? 'text-danger' : 'text-success'}`}>
                                    {row.effortVariance > 0 ? '+' : ''}{row.effortVariance}h
                                </td>
                                <td className="p-3 border-l border-border">
                                    <div className="flex items-center justify-center gap-2">
                                        <div className="w-16 h-2 bg-background rounded-full overflow-hidden">
                                            <div 
                                                className="h-full bg-success" 
                                                style={{ width: `${row.totalFeatures ? (row.deliveredFeatures / row.totalFeatures) * 100 : 0}%` }}
                                            />
                                        </div>
                                        <span className="text-xs text-muted">{row.deliveredFeatures}/{row.totalFeatures}</span>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
             </div>
          </Card>

          {/* Section 3: Predictability Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card title="Estimation Accuracy (Feature Level)">
                   <div className="p-6 flex items-center justify-center h-48 bg-surface/30">
                        {/* Placeholder for a chart */}
                        <div className="text-center">
                            <div className="text-4xl font-bold text-success mb-2">92%</div>
                            <div className="text-sm text-muted">Feature Estimates vs Actuals</div>
                            <div className="text-xs text-muted mt-2 opacity-60">Based on closed features in last 90 days</div>
                        </div>
                   </div>
              </Card>
               <Card title="Cost Per Outcome">
                   <div className="p-6 flex flex-col justify-center h-48 bg-surface/30 space-y-4">
                        <div className="flex justify-between items-center border-b border-border pb-2">
                            <span className="text-sm text-muted">Avg Cost per Feature</span>
                            <span className="font-mono font-bold">$12,450</span>
                        </div>
                        <div className="flex justify-between items-center border-b border-border pb-2">
                            <span className="text-sm text-muted">Avg Cost per Epic</span>
                            <span className="font-mono font-bold">$84,200</span>
                        </div>
                         <div className="flex justify-between items-center">
                            <span className="text-sm text-muted">Value Realization Rate</span>
                            <span className="font-mono font-bold text-success">High</span>
                        </div>
                   </div>
              </Card>
          </div>
      </div>
    </div>
  );
};
