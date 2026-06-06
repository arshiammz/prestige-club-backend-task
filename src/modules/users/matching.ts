export type MatchableUser = {
  id: string;
  age: number;
  city: string;
  goals: string[];
  scoreSelfGrowth: number;
};

export function calculateCompatibilityScore(
  user: MatchableUser,
  candidate: MatchableUser,
): number {
  const cityScore =
    user.city.toLowerCase() === candidate.city.toLowerCase() ? 100 : 0;

  const ageDifference = Math.abs(user.age - candidate.age);
  const ageScore = 100 * Math.max(0, 1 - ageDifference / 20);

  const userGoals = new Set(user.goals.map((goal) => goal.toLowerCase()));
  const candidateGoals = new Set(
    candidate.goals.map((goal) => goal.toLowerCase()),
  );

  const sharedGoalsCount = [...userGoals].filter((goal) =>
    candidateGoals.has(goal),
  ).length;

  const uniqueGoalsCount = new Set([...userGoals, ...candidateGoals]).size;

  const goalsScore =
    uniqueGoalsCount === 0 ? 0 : (100 * sharedGoalsCount) / uniqueGoalsCount;

  const selfGrowthDifference = Math.abs(
    user.scoreSelfGrowth - candidate.scoreSelfGrowth,
  );

  const selfGrowthScore = Math.max(0, 100 - selfGrowthDifference);

  const finalScore =
    0.2 * cityScore +
    0.2 * ageScore +
    0.3 * goalsScore +
    0.3 * selfGrowthScore;

  return Number(finalScore.toFixed(2));
}