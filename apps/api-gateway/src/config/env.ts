import { z } from "zod";

const envSchema = z.object({
  ORDER_HOLD_MINUTES: z.coerce.number().int().positive().default(15),

  SWEEPER_ENABLED: z
    .enum(["true", "false"])
    .default("true")
    .transform((value) => value === "true"),

  SWEEPER_BATCH: z.coerce.number().int().positive().default(200),
});

export const env = envSchema.parse(process.env);
