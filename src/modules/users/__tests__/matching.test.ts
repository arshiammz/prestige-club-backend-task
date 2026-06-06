import { describe, expect, it } from 'vitest';
import { calculateCompatibilityScore } from '../matching.js';

describe('calculateCompatibilityScore', () => {
  it('should return a high score for very compatible users', () => {
    const user = {
      id: 'user-1',
      age: 29,
      city: 'Tehran',
      goals: ['fitness', 'learning', 'career'],
      scoreSelfGrowth: 80,
    };

    const candidate = {
      id: 'user-2',
      age: 28,
      city: 'Tehran',
      goals: ['career', 'fitness', 'networking'],
      scoreSelfGrowth: 82,
    };

    const score = calculateCompatibilityScore(user, candidate);

    expect(score).toBe(83.4);
  });

  it('should return a lower score for less compatible users', () => {
    const user = {
      id: 'user-1',
      age: 29,
      city: 'Tehran',
      goals: ['fitness', 'learning', 'career'],
      scoreSelfGrowth: 80,
    };

    const candidate = {
      id: 'user-2',
      age: 35,
      city: 'Shiraz',
      goals: ['business', 'networking', 'career'],
      scoreSelfGrowth: 70,
    };

    const score = calculateCompatibilityScore(user, candidate);

    expect(score).toBe(47);
  });

  it('should return 100 for identical compatibility factors', () => {
    const user = {
      id: 'user-1',
      age: 30,
      city: 'Tehran',
      goals: ['career', 'fitness'],
      scoreSelfGrowth: 90,
    };

    const candidate = {
      id: 'user-2',
      age: 30,
      city: 'Tehran',
      goals: ['career', 'fitness'],
      scoreSelfGrowth: 90,
    };

    const score = calculateCompatibilityScore(user, candidate);

    expect(score).toBe(100);
  });

  it('should return 0 age score when age difference is 20 years or more', () => {
    const user = {
      id: 'user-1',
      age: 20,
      city: 'Tehran',
      goals: ['career'],
      scoreSelfGrowth: 50,
    };

    const candidate = {
      id: 'user-2',
      age: 45,
      city: 'Shiraz',
      goals: ['fitness'],
      scoreSelfGrowth: 0,
    };

    const score = calculateCompatibilityScore(user, candidate);

    expect(score).toBe(15);
  });
});