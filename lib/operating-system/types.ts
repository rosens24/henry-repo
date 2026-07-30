import { z } from "zod";

export const goalStatusSchema = z.enum(["NOT_STARTED", "ON_TRACK", "AT_RISK", "OFF_TRACK", "COMPLETED", "PAUSED", "CANCELLED"]);
export const taskStatusSchema = z.enum(["TODO", "IN_PROGRESS", "BLOCKED", "COMPLETED", "MISSED", "CANCELLED"]);
export const prioritySchema = z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]);

export const createGoalSchema = z.object({
  title: z.string().min(2).max(160),
  description: z.string().max(2000).default(""),
  category: z.string().min(2).max(80),
  goalType: z.string().min(2).max(40).default("weekly"),
  startDate: z.string().date(),
  dueDate: z.string().date(),
  targetValue: z.coerce.number().min(0),
  currentValue: z.coerce.number().min(0).default(0),
  unit: z.string().min(1).max(40).default("count"),
  priority: prioritySchema.default("MEDIUM"),
  confidenceLevel: z.coerce.number().int().min(0).max(100).default(70),
  completionCriteria: z.string().max(2000).default(""),
  userApprovedStrategy: z.string().max(4000).optional(),
});

export const createTaskSchema = z.object({
  goalId: z.string().uuid().optional(),
  title: z.string().min(2).max(180),
  description: z.string().max(2000).default(""),
  dueAt: z.string().datetime().optional(),
  estimatedEffortMinutes: z.coerce.number().int().min(0).optional(),
  priority: prioritySchema.default("MEDIUM"),
  isCritical: z.coerce.boolean().default(false),
});

export const updateTaskSchema = z.object({
  taskId: z.string().uuid(),
  status: taskStatusSchema,
  evidenceNotes: z.string().max(3000).optional(),
});

export const dailyCheckinSchema = z.object({
  checkinDate: z.string().date().default(() => new Date().toISOString().slice(0, 10)),
  completed: z.string().max(4000).default(""),
  notCompleted: z.string().max(4000).default(""),
  currentRevenueDollars: z.coerce.number().min(0).default(0),
  jobsBooked: z.coerce.number().int().min(0).default(0),
  jobsCompleted: z.coerce.number().int().min(0).default(0),
  newCleaningPartners: z.coerce.number().int().min(0).default(0),
  newWebsiteProspects: z.coerce.number().int().min(0).default(0),
  websitesDelivered: z.coerce.number().int().min(0).default(0),
  salesCalls: z.coerce.number().int().min(0).default(0),
  weightLb: z.coerce.number().min(50).max(700).optional(),
  calories: z.coerce.number().int().min(0).optional(),
  steps: z.coerce.number().int().min(0).optional(),
  workoutCompleted: z.coerce.boolean().default(false),
  sleepHours: z.coerce.number().min(0).max(24).optional(),
  energy: z.coerce.number().int().min(1).max(10).optional(),
  notes: z.string().max(4000).default(""),
  newBlockers: z.string().max(4000).default(""),
});

export type CreateGoalInput = z.infer<typeof createGoalSchema>;
export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
export type DailyCheckinInput = z.infer<typeof dailyCheckinSchema>;
export type GoalStatus = z.infer<typeof goalStatusSchema>;
export type TaskStatus = z.infer<typeof taskStatusSchema>;

export type GoalCalculationInput = {
  startDate: Date;
  dueDate: Date;
  targetValue: number;
  currentValue: number;
  existingStatus?: GoalStatus;
  overdueTaskCount: number;
  missedTaskCount: number;
  blockedTaskCount: number;
  overdueCriticalTaskCount: number;
  now?: Date;
};

export type GoalCalculationResult = {
  expectedProgressPercent: number;
  actualProgressPercent: number;
  variancePercent: number;
  status: GoalStatus;
  reasons: string[];
};
