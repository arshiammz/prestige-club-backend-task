import { prisma } from '../../lib/prisma.js';
import {
  calculateCompatibilityScore,
  type MatchableUser,
} from './matching.js';
import type { CreateUserInput } from './user.validation.js';

type UserFromDb = {
  id: string;
  name: string;
  age: number;
  city: string;
  educationLevel: string;
  goals: string[];
  scoreSelfGrowth: number;
  createdAt: Date;
  updatedAt: Date;
};

function formatUser(user: UserFromDb) {
  return {
    id: user.id,
    name: user.name,
    age: user.age,
    city: user.city,
    educationLevel: user.educationLevel,
    goals: user.goals,
    score_selfGrowth: user.scoreSelfGrowth,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

export async function createUser(input: CreateUserInput) {
  const user = await prisma.user.create({
    data: {
      name: input.name,
      age: input.age,
      city: input.city,
      educationLevel: input.educationLevel,
      goals: input.goals,
      scoreSelfGrowth: input.score_selfGrowth,
    },
  });

  return formatUser(user);
}

export async function getUsers() {
  const users = await prisma.user.findMany({
    orderBy: {
      createdAt: 'desc',
    },
  });

  return users.map(formatUser);
}

export async function getTopMatches(userId: string) {
  const user = await prisma.user.findUnique({
    where: {
      id: userId,
    },
  });

  if (!user) {
    return null;
  }

  const candidates = await prisma.user.findMany({
    where: {
      id: {
        not: userId,
      },
    },
  });

  const targetUser: MatchableUser = {
    id: user.id,
    age: user.age,
    city: user.city,
    goals: user.goals,
    scoreSelfGrowth: user.scoreSelfGrowth,
  };

  const matches = candidates
    .map((candidate) => {
      const matchCandidate: MatchableUser = {
        id: candidate.id,
        age: candidate.age,
        city: candidate.city,
        goals: candidate.goals,
        scoreSelfGrowth: candidate.scoreSelfGrowth,
      };

      const compatibilityScore = calculateCompatibilityScore(
        targetUser,
        matchCandidate,
      );

      return {
        ...formatUser(candidate),
        compatibilityScore,
      };
    })
    .sort((a, b) => b.compatibilityScore - a.compatibilityScore)
    .slice(0, 3);

  return matches;
}