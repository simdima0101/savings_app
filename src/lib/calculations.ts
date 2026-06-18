// Savings math: how much to set aside per day/week/month, and a realism check.

export interface SavingsBreakdown {
  perDay: number;
  perWeek: number;
  perMonth: number;
}

// Split a target amount across a period. `remaining` lets us recompute after
// withdrawals/deposits using only what's left to save.
export function breakdownFor(
  remainingAmount: number,
  periodMonths: number,
): SavingsBreakdown {
  const months = Math.max(periodMonths, 0.1);
  const perMonth = remainingAmount / months;
  const perDay = perMonth / 30;
  const perWeek = perDay * 7;
  return {
    perDay: Math.max(perDay, 0),
    perWeek: Math.max(perWeek, 0),
    perMonth: Math.max(perMonth, 0),
  };
}

// Translate a money amount into "goal days" — how many days of the planned
// daily saving it represents. Used to make a spend/resist tangible:
// "эта покупка = 4 дня от цели". Returns 0 when the daily target is unknown.
export function costInGoalDays(amount: number, dailyTarget: number): number {
  if (dailyTarget <= 0) return 0;
  return Math.round(amount / dailyTarget);
}

export type Realism = "comfortable" | "tight" | "unrealistic";

// Compares the required monthly saving against income. Based on the common
// 20% savings guideline (50/30/20 rule). >50% of income is unrealistic.
export function assessRealism(
  monthlyTarget: number,
  monthlyIncome: number,
): { level: Realism; ratio: number; message: string } {
  if (monthlyIncome <= 0) {
    return { level: "tight", ratio: 0, message: "Укажи доход, чтобы оценить план." };
  }
  const ratio = monthlyTarget / monthlyIncome;
  if (ratio > 0.5) {
    return {
      level: "unrealistic",
      ratio,
      message:
        "Это больше половины твоего дохода — слишком тяжело. Увеличь срок, чтобы план был реалистичным.",
    };
  }
  if (ratio > 0.3) {
    return {
      level: "tight",
      ratio,
      message:
        "Амбициозно: уйдёт заметная часть дохода. Выполнимо, но потребует дисциплины.",
    };
  }
  return {
    level: "comfortable",
    ratio,
    message: "Комфортный план — укладывается в здоровые 30% дохода.",
  };
}

// Recompute the plan for an existing goal given the current saved amount and
// remaining time. Used after a deposit/withdrawal so targets stay honest.
export function recomputeTargets(
  targetAmount: number,
  currentAmount: number,
  deadlineDate: string,
  todayIso: string,
): SavingsBreakdown {
  const remaining = Math.max(targetAmount - currentAmount, 0);
  const msLeft = new Date(deadlineDate).getTime() - new Date(todayIso).getTime();
  const daysLeft = Math.max(Math.ceil(msLeft / 86_400_000), 1);
  return breakdownFor(remaining, daysLeft / 30);
}
