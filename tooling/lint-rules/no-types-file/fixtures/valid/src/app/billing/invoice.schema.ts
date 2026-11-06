import { z } from "zod";

export const invoiceSchema = z.object({ id: z.string(), totalCents: z.number().int() });
export type Invoice = z.infer<typeof invoiceSchema>;
