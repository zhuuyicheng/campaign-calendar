import { z } from "zod";
import type { Campaign, CampaignInput } from "./campaign";
import { formatCashback, hasAtMostTwoDecimals, isHigherCashback } from "./cashback";
import { parseInstant, toSgtIso } from "./time";

/** The field messages from SPEC §3. The two R2 messages name the value they compare against. */
export const MESSAGES = {
  required: "Required",
  moreThanZero: "Must be more than 0",
  twoDecimals: "At most 2 decimal places",
  httpUrl: "Must start with http:// or https://",
  time: "Use a valid date and time with an offset, e.g. 2026-12-01T00:00:00+08:00",
  endAfterStart: "Must be after the start",
  sameType: (type: string) => `Must match the cashback type (${type})`,
  higher: (previous: string) => `Must be higher than the previous cashback (${previous})`,
} as const;

const cashbackSchema = z.object({
  type: z.enum(["percent", "fixed"]),
  value: z
    // CMS-4.5: a blank form value arrives as null (or is left out): "Required". Other wrong types keep Zod's message.
    .number({ error: (issue) => (issue.input == null ? MESSAGES.required : undefined) })
    .gt(0, { error: MESSAGES.moreThanZero }) // A2
    .refine(hasAtMostTwoDecimals, { error: MESSAGES.twoDecimals }), // A1
  up_to: z.boolean(),
});

/** A4, R3.1: any offset in, always +08:00 out. */
const timeSchema = z
  .string()
  .refine((s) => parseInstant(s) !== null, { error: MESSAGES.time })
  .transform((s) => toSgtIso(s) ?? s);

/**
 * True when no earlier issue sits under any of these top-level fields. An issue with an empty path means
 * the input itself isn't an object (null, "x", 5, []): then nothing can be checked, so safeParse fails
 * instead of throwing.
 */
function fieldsValid(issues: readonly { path?: readonly PropertyKey[] | undefined }[], fields: readonly string[]) {
  return !issues.some((issue) => !issue.path?.length || fields.includes(String(issue.path[0])));
}

/**
 * The input for creating or updating a campaign (CMS-4, API-5). Unknown keys and `id` are dropped (A9);
 * `logo_url` and `previous_cashback` may be null or left out (= null). R2 and R5 run once their own
 * fields are valid, even when other fields fail, so every failing field is reported at once.
 */
export const campaignInputSchema = z
  .object({
    merchant_name: z.string().trim().min(1, { error: MESSAGES.required }), // A5
    logo_url: z.string().regex(/^https?:\/\//, { error: MESSAGES.httpUrl }).nullable().default(null), // A6
    cashback: cashbackSchema,
    previous_cashback: cashbackSchema.nullable().default(null),
    start_at: timeSchema,
    end_at: timeSchema,
  })
  .superRefine(
    // R2, A3: same type first; only then is the value compared.
    ({ cashback, previous_cashback: previous }, ctx) => {
      if (previous === null) return;
      if (previous.type !== cashback.type) {
        ctx.addIssue({ code: "custom", path: ["previous_cashback", "type"], message: MESSAGES.sameType(cashback.type) });
      } else if (!isHigherCashback(cashback, previous)) {
        ctx.addIssue({ code: "custom", path: ["cashback", "value"], message: MESSAGES.higher(formatCashback(previous)) });
      }
    },
    { when: (payload) => fieldsValid(payload.issues, ["cashback", "previous_cashback"]) },
  )
  .superRefine(
    // R5: instants are compared, not text.
    ({ start_at, end_at }, ctx) => {
      const start = parseInstant(start_at);
      const end = parseInstant(end_at);
      if (start !== null && end !== null && end <= start) {
        ctx.addIssue({ code: "custom", path: ["end_at"], message: MESSAGES.endAfterStart });
      }
    },
    { when: (payload) => fieldsValid(payload.issues, ["start_at", "end_at"]) },
  ) satisfies z.ZodType<CampaignInput>;

/** API-6: a campaign as the API returns it: the input contract plus its server-generated id (A9). */
export const campaignSchema = campaignInputSchema.safeExtend({ id: z.string() }) satisfies z.ZodType<Campaign>;

/** API-1: the list the API returns. */
export const campaignListSchema = z.array(campaignSchema);

/** SPEC §4: every error body has `error`; a validation error adds `fields`, one message per dot path. */
export const apiErrorSchema = z.object({
  error: z.string(),
  fields: z.record(z.string(), z.string()).optional(),
});

/** API-5: one message per dot path into the body (`cashback.value`); the first issue on a path wins. */
export function toFieldErrors(error: z.ZodError): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const issue of error.issues) {
    const path = issue.path.map(String).join(".");
    fields[path] ??= issue.message;
  }
  return fields;
}
