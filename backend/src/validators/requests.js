import { z } from 'zod';

const dateOnly = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((value) => {
    const date = new Date(`${value}T00:00:00.000Z`);
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }, 'Invalid calendar date');

export const leaveRequestSchema = z
  .object({
    type: z.enum(['Annual Leave', 'Sick Leave', 'Personal Leave', 'Work From Home', 'Other']),
    start_date: dateOnly,
    end_date: dateOnly,
    reason: z.string().max(2000).nullable().optional(),
  })
  .strict()
  .refine((value) => value.end_date >= value.start_date, {
    message: 'End date must be on or after start date',
    path: ['end_date'],
  });
