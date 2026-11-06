import { z } from "zod";

export const createProjectInput = z.object({ name: z.string().min(1) });
export type CreateProjectInput = z.infer<typeof createProjectInput>;
