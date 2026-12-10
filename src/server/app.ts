import Fastify, { type FastifyInstance } from "fastify";
import { campaignInputSchema, toFieldErrors } from "../domain/schema";
import type { CampaignRepository } from "./repository";

interface IdParams {
  id: string;
}

type ParseResult =
  | { ok: true; input: ReturnType<typeof campaignInputSchema.parse> }
  | { ok: false; body: { error: string; fields?: Record<string, string> } };

/** API-5: the domain schema decides; every failing field is named at once. */
function parseCampaignBody(body: unknown): ParseResult {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return { ok: false, body: { error: "Body must be a JSON object" } };
  }
  const result = campaignInputSchema.safeParse(body);
  if (result.success) return { ok: true, input: result.data };
  return { ok: false, body: { error: "Validation failed", fields: toFieldErrors(result.error) } };
}

const INVALID_JSON_CODES = new Set(["FST_ERR_CTP_INVALID_JSON_BODY","FST_ERR_CTP_EMPTY_JSON_BODY"]);

/** A 4xx that Fastify raised before a route ran (bad JSON, wrong content type…), or null for anything else. */
function clientError(error: unknown): { status: number; message: string } | null {
  if (!(error instanceof Error) || !("statusCode" in error) || typeof error.statusCode !== "number") return null;
  if (error.statusCode < 400 || error.statusCode >= 500) return null;
  const code = "code" in error ? error.code : undefined;
  const message = typeof code === "string" && INVALID_JSON_CODES.has(code) ? "Invalid JSON" : error.message;
  return { status: error.statusCode, message };
}

/** The campaigns API (SPEC §4) under /api. The repository is passed in so tests can replace it. */
export function buildApp(repository: CampaignRepository, options: { logger?: boolean } = {}): FastifyInstance {
  const app = Fastify({ logger: options.logger ?? false });

  // API-7: client errors keep their status; anything else is a 500 that never shows the cause.
  app.setErrorHandler((error: unknown, request, reply) => {
    const client = clientError(error);
    if (client !== null) return reply.status(client.status).send({ error: client.message });
    request.log.error(error);
    return reply.status(500).send({ error: "Internal server error" });
  });

  app.setNotFoundHandler((_request, reply) => reply.status(404).send({ error: "Not found" }));

  // API-1
  app.get("/api/campaigns", async () => repository.list());

  // API-2
  app.post("/api/campaigns", async (request, reply) => {
    const parsed = parseCampaignBody(request.body);
    if (!parsed.ok) return reply.status(400).send(parsed.body);
    return reply.status(201).send(await repository.create(parsed.input));
  });

  // API-3: PUT replaces the whole campaign.
  app.put<{ Params: IdParams }>("/api/campaigns/:id", async (request, reply) => {
    const parsed = parseCampaignBody(request.body);
    if (!parsed.ok) return reply.status(400).send(parsed.body);
    const updated = await repository.update(request.params.id, parsed.input);
    if (updated === null) return reply.status(404).send({ error: "Campaign not found" });
    return updated;
  });

  // API-4
  app.delete<{ Params: IdParams }>("/api/campaigns/:id", async (request, reply) => {
    const removed = await repository.remove(request.params.id);
    if (!removed) return reply.status(404).send({ error: "Campaign not found" });
    return reply.status(204).send();
  });

  return app;
}
