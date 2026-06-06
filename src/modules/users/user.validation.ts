import { z } from 'zod';

const educationLevels = [
  'HIGH_SCHOOL',
  'BACHELOR',
  'MASTER',
  'PHD',
  'OTHER',
] as const;

export const createUserSchema = z
  .object({
    name: z.string().trim().min(1, 'Name is required'),
    age: z.number().int().min(1, 'Age must be positive'),
    city: z.string().trim().min(1, 'City is required'),
    educationLevel: z.enum(educationLevels),
    goals: z
      .array(z.string().trim().min(1))
      .min(1, 'At least one goal is required'),
    score_selfGrowth: z
      .number()
      .min(0, 'score_selfGrowth must be at least 0')
      .max(100, 'score_selfGrowth must be at most 100'),
  })
  .transform((data) => ({
    ...data,
    goals: Array.from(new Set(data.goals.map((goal) => goal.toLowerCase()))),
  }));

export type CreateUserInput = z.infer<typeof createUserSchema>;