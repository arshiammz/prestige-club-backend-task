import Fastify from 'fastify';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import { userRoutes } from './modules/users/user.routes.js';

export async function buildApp() {
  const app = Fastify({
    logger: true,
  });

  await app.register(swagger, {
    openapi: {
      info: {
        title: 'Prestige Club Matching API',
        description:
          'A simplified user matching system built with Fastify, Prisma, and PostgreSQL.',
        version: '1.0.0',
      },
      tags: [
        {
          name: 'Health',
          description: 'Health check endpoints',
        },
        {
          name: 'Users',
          description: 'User management and matching endpoints',
        },
      ],
    },
  });

  await app.register(swaggerUi, {
    routePrefix: '/docs',
  });

  app.get(
    '/health',
    {
      schema: {
        tags: ['Health'],
        summary: 'Health check',
        response: {
          200: {
            type: 'object',
            properties: {
              status: { type: 'string' },
            },
          },
        },
      },
    },
    async () => {
      return {
        status: 'ok',
      };
    },
  );

  await app.register(userRoutes);

  app.setErrorHandler((error, request, reply) => {
    request.log.error(error);

    return reply.status(500).send({
      message: 'Internal server error',
    });
  });

  return app;
}