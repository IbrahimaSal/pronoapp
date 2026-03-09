export interface SportAllocation {
  quota: number;
  intervalMs: number;
  estimatedLiveMin: number;
  priority: number;
}

export interface BudgetPlan {
  generatedAt: Date;
  totalBudget: number;
  allocations: Record<string, SportAllocation>;
  warnings: string[];
}
