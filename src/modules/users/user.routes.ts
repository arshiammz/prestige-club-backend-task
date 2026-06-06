import type { FastifyInstance } from 'fastify';
import { createUser, getTopMatches, getUsers } from './user.service.js';
import { createUserSchema } from './user.validation.js';

const userResponseSchema = {
  type: 'object',
  properties: {
    id: { type: 'string', format: 'uuid' },
    name: { type: 'string' },
    age: { type: 'integer' },
    city: { type: 'string' },
    educationLevel: {
      type: 'string',
      enum: ['HIGH_SCHOOL', 'BACHELOR', 'MASTER', 'PHD', 'OTHER'],
    },
    goals: {
      type: 'array',
      items: { type: 'string' },
    },
    score_selfGrowth: {
      type: 'number',
      minimum: 0,
      maximum: 100,
    },
    createdAt: { type: 'string' },
    updatedAt: { type: 'string' },
  },
};

const matchResponseSchema = {
  ...userResponseSchema,
  properties: {
    ...userResponseSchema.properties,
    compatibilityScore: { type: 'number' },
  },
};

export async function userRoutes(app: FastifyInstance) {
  app.post(
    '/users',
    {
      schema: {
        tags: ['Users'],
        summary: 'Create a new user',
        body: {
          type: 'object',
          required: [
            'name',
            'age',
            'city',
            'educationLevel',
            'goals',
            'score_selfGrowth',
          ],
          properties: {
            name: { type: 'string' },
            age: { type: 'integer', minimum: 1 },
            city: { type: 'string' },
            educationLevel: {
              type: 'string',
              enum: ['HIGH_SCHOOL', 'BACHELOR', 'MASTER', 'PHD', 'OTHER'],
            },
            goals: {
              type: 'array',
              items: { type: 'string' },
              minItems: 1,
            },
            score_selfGrowth: {
              type: 'number',
              minimum: 0,
              maximum: 100,
            },
          },
        },
        response: {
          201: userResponseSchema,
          400: {
            type: 'object',
            properties: {
              message: { type: 'string' },
              errors: { type: 'object' },
            },
          },
        },
      },
    },
    async (request, reply) => {
      const parsedBody = createUserSchema.safeParse(request.body);

      if (!parsedBody.success) {
        return reply.status(400).send({
          message: 'Validation failed',
          errors: parsedBody.error.flatten(),
        });
      }

      const user = await createUser(parsedBody.data);

      return reply.status(201).send(user);
    },
  );

  app.get(
    '/users',
    {
      schema: {
        tags: ['Users'],
        summary: 'Retrieve all users',
        response: {
          200: {
            type: 'array',
            items: userResponseSchema,
          },
        },
      },
    },
    async () => {
      return getUsers();
    },
  );

  app.get(
    '/users/:id/match',
    {
      schema: {
        tags: ['Users'],
        summary: 'Get top 3 compatible users for a user',
        params: {
          type: 'object',
          required: ['id'],
          properties: {
            id: { type: 'string', format: 'uuid' },
          },
        },
        response: {
          200: {
            type: 'object',
            properties: {
              userId: { type: 'string', format: 'uuid' },
              matches: {
                type: 'array',
                items: matchResponseSchema,
              },
            },
          },
          404: {
            type: 'object',
            properties: {
              message: { type: 'string' },
            },
          },
        },
      },
    },
    async (request, reply) => {
      const { id } = request.params as { id: string };

      const matches = await getTopMatches(id);

      if (!matches) {
        return reply.status(404).send({
          message: 'User not found',
        });
      }

      return {
        userId: id,
        matches,
      };
    },
  );
}