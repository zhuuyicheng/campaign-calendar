import { buildApp } from "./app";
import { createPool } from "./database";
import { createCampaignRepository } from "./repository";

const port = Number(process.env.PORT ?? 3000);
const app = buildApp(createCampaignRepository(createPool()), { logger: true });

await app.listen({ port, host: "127.0.0.1" });
