import type { Campaign } from "../domain/campaign";
import { apiErrorSchema, campaignListSchema, campaignSchema } from "../domain/schema";
import type { CampaignBody } from "./campaign-form";

/** A non-2xx answer from the API: its `error` text and, for a validation error, one message per field. */
export class ApiError extends Error {
  readonly fields: Record<string, string>;

  constructor(message: string, fields: Record<string, string> = {}) {
    super(message);
    this.name = "ApiError";
    this.fields = fields;
  }
}

/** Sends a request to `/api` and returns the parsed JSON body, or throws an ApiError. */
async function request(path: string, init: RequestInit = {}): Promise<unknown> {
  const response = await fetch(`/api${path}`, init);
  const body: unknown = response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) {
    const parsed = apiErrorSchema.safeParse(body);
    throw parsed.success
      ? new ApiError(parsed.data.error, parsed.data.fields)
      : new ApiError(`Request failed (${response.status})`);
  }
  return body;
}

function jsonInit(method: string, body: CampaignBody): RequestInit {
  return { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) };
}

/** API-1: every campaign, in the API's order. */
export async function listCampaigns(): Promise<Campaign[]> {
  return campaignListSchema.parse(await request("/campaigns"));
}

/** API-2 */
export async function createCampaign(body: CampaignBody): Promise<Campaign> {
  return campaignSchema.parse(await request("/campaigns", jsonInit("POST", body)));
}

/** API-3 */
export async function updateCampaign(id: string, body: CampaignBody): Promise<Campaign> {
  return campaignSchema.parse(await request(`/campaigns/${encodeURIComponent(id)}`, jsonInit("PUT", body)));
}

/** API-4 */
export async function deleteCampaign(id: string): Promise<void> {
  await request(`/campaigns/${encodeURIComponent(id)}`, { method: "DELETE" });
}

/** A message to show for any failure. */
export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Something went wrong";
}
