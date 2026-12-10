// `npm run db:reset`: recreate the campaigns table and load the seed data, dated from today.
import { campaignInputSchema } from "../domain/schema";
import { createPool } from "./database";
import { createCampaignRepository, resetSchema } from "./repository";
import { seedCampaigns } from "./seed";

const pool = createPool();
try {
  await resetSchema(pool);
  const repository = createCampaignRepository(pool);
  const seeds = seedCampaigns(new Date());
  // Seeds go through the same validation as the API, so bad demo data fails loudly here.
  for (const seed of seeds) await repository.create(campaignInputSchema.parse(seed));
  console.log(`Recreated the campaigns table with ${seeds.length} seed campaigns.`);
} finally {
  await pool.end();
}
