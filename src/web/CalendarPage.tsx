import { useEffect, useState } from "react";
import type { Campaign, CampaignStatus } from "../domain/campaign";
import { groupCampaigns } from "../domain/agenda";
import { searchCampaigns } from "../domain/search";
import { errorMessage, listCampaigns } from "./campaigns-api";
import { CampaignCard } from "./CampaignCard";

const GROUP_TITLES: Record<CampaignStatus, string> = { live: "Live", upcoming: "Upcoming", ended: "Ended" };

/** The shopper calendar at `/`: campaigns grouped by status (CAL-3), searchable by merchant (CAL-4). */
export function CalendarPage() {
  const [campaigns, setCampaigns] = useState<Campaign[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  useEffect(() => {
    listCampaigns().then(setCampaigns, (error: unknown) => setLoadError(errorMessage(error)));
  }, []);

  const groups = campaigns === null ? [] : groupCampaigns(searchCampaigns(campaigns, query), new Date());
  const shown = groups.filter((group) => group.campaigns.length > 0);

  return (
    <main>
      <nav>
        <a href="/cms">Staff CMS</a>
      </nav>
      <h1>Cashback campaigns</h1>
      <label className="search">
        Search by merchant{" "}
        <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} />
      </label>
      {loadError !== null && <p className="error">Could not load campaigns: {loadError}</p>}
      {campaigns !== null && shown.length === 0 && <p>No campaigns match</p>}
      {shown.map((group) => (
        <section key={group.status}>
          <h2>{GROUP_TITLES[group.status]}</h2>
          <ul className="cards">
            {group.campaigns.map((campaign) => (
              <CampaignCard key={campaign.id} campaign={campaign} />
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}
