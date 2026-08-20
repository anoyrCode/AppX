import type { GoalAllocation } from './goalAllocationRepository';
import type { Goal, GoalPriority } from './goalRepository';

export type GoalStatus = 'in_progress' | 'achieved';

export interface GoalProgress {
  goal: Goal;
  saved: number;
  /** Target minus saved. Negative once a goal is saved past its target. */
  remaining: number;
  percentUsed: number;
  status: GoalStatus;
}

const PRIORITY_WEIGHT: Record<GoalPriority, number> = { high: 3, medium: 2, low: 1 };

export function calculateGoalProgress(goals: Goal[], allocations: GoalAllocation[]): GoalProgress[] {
  const progress = goals.map((goal) => {
    const saved = allocations
      .filter((allocation) => allocation.goalId === goal.id)
      .reduce((total, allocation) => total + allocation.amount, 0);

    // A zero target would make the percentage infinite; treat any saving
    // against it as fully achieved rather than emitting Infinity.
    const percentUsed =
      goal.targetAmount === 0 ? (saved > 0 ? 100 : 0) : Math.round((saved / goal.targetAmount) * 100);

    const status: GoalStatus = goal.targetAmount > 0 && saved >= goal.targetAmount ? 'achieved' : 'in_progress';

    return { goal, saved, remaining: goal.targetAmount - saved, percentUsed, status };
  });

  // Highest priority first, then the soonest deadline; goals with no
  // deadline sort last within their priority tier.
  return progress.sort((a, b) => {
    const weightDiff = PRIORITY_WEIGHT[b.goal.priority] - PRIORITY_WEIGHT[a.goal.priority];
    if (weightDiff !== 0) {
      return weightDiff;
    }
    if (!a.goal.targetDate && !b.goal.targetDate) {
      return 0;
    }
    if (!a.goal.targetDate) {
      return 1;
    }
    if (!b.goal.targetDate) {
      return -1;
    }
    return a.goal.targetDate.getTime() - b.goal.targetDate.getTime();
  });
}
