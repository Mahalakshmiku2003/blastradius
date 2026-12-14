import { z } from 'zod';

export const createScanSchema = z.object({
  name: z
    .string({ required_error: 'Scan name is required' })
    .trim()
    .min(1, 'Scan name must be at least 1 character')
    .max(100, 'Scan name must be at most 100 characters'),
});

export const scanIdParamSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid scan id'),
});

export const impactQuerySchema = z.object({
  file: z
    .string({ required_error: 'Query parameter "file" is required' })
    .trim()
    .min(1, 'Query parameter "file" is required'),
});

export const createAnalysisBodySchema = z.object({
  file: z
    .string({ required_error: '"file" is required' })
    .trim()
    .min(1, '"file" is required'),
});
