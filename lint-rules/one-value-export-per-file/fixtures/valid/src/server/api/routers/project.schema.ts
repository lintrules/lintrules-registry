import { z } from "zod";

export const createProjectInput = z.object({ name: z.string().min(1) });
export const renameProjectInput = z.object({ id: z.string(), name: z.string().min(1) });
