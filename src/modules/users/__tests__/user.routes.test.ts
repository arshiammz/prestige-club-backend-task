import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { buildApp } from '../../../app.js';
import { prisma } from '../../../lib/prisma.js';

const app = await buildApp();

describe('User routes', () => {
  beforeEach(async () => {
    await prisma.user.deleteMany();
  });

  afterAll(async () => {
    await app.close();
    await prisma.$disconnect();
  });

  it('should return health status', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/health',
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      status: 'ok',
    });
  });

  it('should create a user', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/users',
      payload: {
        name: 'Ali',
        age: 28,
        city: 'Tehran',
        educationLevel: 'BACHELOR',
        goals: ['career', 'fitness', 'networking'],
        score_selfGrowth: 82,
      },
    });

    expect(response.statusCode).toBe(201);

    const body = response.json();

    expect(body).toMatchObject({
      name: 'Ali',
      age: 28,
      city: 'Tehran',
      educationLevel: 'BACHELOR',
      goals: ['career', 'fitness', 'networking'],
      score_selfGrowth: 82,
    });

    expect(body.id).toBeDefined();
    expect(body.createdAt).toBeDefined();
    expect(body.updatedAt).toBeDefined();
  });

  it('should retrieve all users', async () => {
    await prisma.user.createMany({
      data: [
        {
          name: 'Ali',
          age: 28,
          city: 'Tehran',
          educationLevel: 'BACHELOR',
          goals: ['career', 'fitness'],
          scoreSelfGrowth: 82,
        },
        {
          name: 'Sara',
          age: 26,
          city: 'Tehran',
          educationLevel: 'MASTER',
          goals: ['career', 'travel'],
          scoreSelfGrowth: 88,
        },
      ],
    });

    const response = await app.inject({
      method: 'GET',
      url: '/users',
    });

    expect(response.statusCode).toBe(200);

    const body = response.json();

    expect(body).toHaveLength(2);
    expect(body[0].id).toBeDefined();
    expect(body[1].id).toBeDefined();
  });

  it('should reject invalid user payload', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/users',
      payload: {
        name: '   ',
        age: 28,
        city: 'Tehran',
        educationLevel: 'BACHELOR',
        goals: ['career'],
        score_selfGrowth: 82,
      },
    });

    expect(response.statusCode).toBe(400);
    expect(response.json().message).toBe('Validation failed');
  });

  it('should return top 3 matches sorted by compatibility score', async () => {
    const nima = await prisma.user.create({
      data: {
        name: 'Nima',
        age: 29,
        city: 'Tehran',
        educationLevel: 'PHD',
        goals: ['fitness', 'learning', 'career'],
        scoreSelfGrowth: 80,
      },
    });

    await prisma.user.createMany({
      data: [
        {
          name: 'Ali',
          age: 28,
          city: 'Tehran',
          educationLevel: 'BACHELOR',
          goals: ['career', 'fitness', 'networking'],
          scoreSelfGrowth: 82,
        },
        {
          name: 'Sara',
          age: 26,
          city: 'Tehran',
          educationLevel: 'MASTER',
          goals: ['career', 'fitness', 'travel'],
          scoreSelfGrowth: 88,
        },
        {
          name: 'Reza',
          age: 35,
          city: 'Shiraz',
          educationLevel: 'BACHELOR',
          goals: ['business', 'networking', 'career'],
          scoreSelfGrowth: 70,
        },
        {
          name: 'Farhad',
          age: 50,
          city: 'Tabriz',
          educationLevel: 'OTHER',
          goals: ['music'],
          scoreSelfGrowth: 20,
        },
      ],
    });

    const response = await app.inject({
      method: 'GET',
      url: `/users/${nima.id}/match`,
    });

    expect(response.statusCode).toBe(200);

    const body = response.json();

    expect(body.userId).toBe(nima.id);
    expect(body.matches).toHaveLength(3);

    expect(body.matches[0].name).toBe('Ali');
    expect(body.matches[0].compatibilityScore).toBe(83.4);

    expect(body.matches[1].name).toBe('Sara');
    expect(body.matches[1].compatibilityScore).toBe(79.6);

    expect(body.matches[2].name).toBe('Reza');
    expect(body.matches[2].compatibilityScore).toBe(47);
  });

  it('should return 404 when matching user does not exist', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/users/00000000-0000-0000-0000-000000000000/match',
    });

    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({
      message: 'User not found',
    });
  });
});