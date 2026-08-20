import { calculateGoalProgress } from './calculateGoalProgress';
import type { Goal } from './goalRepository';
import type { GoalAllocation } from './goalAllocationRepository';

function goal(overrides: Partial<Goal>): Goal {
  return {
    id: 'g1',
    name: 'Goal',
    targetAmount: 1000000,
    targetDate: null,
    priority: 'medium',
    createdAt: new Date(),
    ...overrides,
  };
}

function allocation(overrides: Partial<GoalAllocation>): GoalAllocation {
  return {
    id: 'a1',
    goalId: 'g1',
    amount: 0,
    occurredAt: new Date(),
    createdAt: new Date(),
    ...overrides,
  };
}

describe('calculateGoalProgress', () => {
  it('reports zero saved when there are no allocations', () => {
    const [progress] = calculateGoalProgress([goal({})], []);

    expect(progress.saved).toBe(0);
    expect(progress.remaining).toBe(1000000);
    expect(progress.percentUsed).toBe(0);
    expect(progress.status).toBe('in_progress');
  });

  it('sums only allocations belonging to that goal', () => {
    const [progress] = calculateGoalProgress(
      [goal({})],
      [allocation({ amount: 300000 }), allocation({ amount: 100000, goalId: 'other' })]
    );

    expect(progress.saved).toBe(300000);
  });

  it('nets contributions and withdrawals', () => {
    const [progress] = calculateGoalProgress(
      [goal({})],
      [allocation({ amount: 300000 }), allocation({ amount: -100000 })]
    );

    expect(progress.saved).toBe(200000);
  });

  it('marks a goal achieved once saved reaches the target', () => {
    const [progress] = calculateGoalProgress(
      [goal({ targetAmount: 200000 })],
      [allocation({ amount: 200000 })]
    );

    expect(progress.status).toBe('achieved');
    expect(progress.remaining).toBe(0);
  });

  it('guards against a zero target instead of dividing by zero', () => {
    const [progress] = calculateGoalProgress([goal({ targetAmount: 0 })], [allocation({ amount: 5000 })]);

    expect(Number.isFinite(progress.percentUsed)).toBe(true);
  });

  it('sorts by priority, then soonest target date, no-date goals last', () => {
    const results = calculateGoalProgress(
      [
        goal({ id: 'low', priority: 'low', targetDate: null }),
        goal({ id: 'high-far', priority: 'high', targetDate: new Date(2027, 0, 1) }),
        goal({ id: 'high-near', priority: 'high', targetDate: new Date(2026, 6, 1) }),
        goal({ id: 'medium', priority: 'medium', targetDate: null }),
      ],
      []
    );

    expect(results.map((entry) => entry.goal.id)).toEqual(['high-near', 'high-far', 'medium', 'low']);
  });
});
