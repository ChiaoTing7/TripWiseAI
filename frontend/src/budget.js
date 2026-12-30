export const budgetAmounts = {
  MYR: [450, 1000, 2300],
  USD: [100, 220, 500],
  EUR: [90, 200, 450],
  GBP: [80, 175, 400],
  JPY: [15000, 32000, 75000],
  CAD: [135, 300, 675],
  AUD: [150, 330, 750],
}

export function getBudgetPerPersonDay(currency, budget) {
  const index = ['budget', 'moderate', 'luxury'].indexOf(budget)
  return budgetAmounts[currency]?.[index >= 0 ? index : 1] ?? 0
}
