import type { Campaign } from "../domain/campaign";
import { formatCashback, isUpsized } from "../domain/cashback";
import { formatSgt } from "../domain/time";
import { MerchantLogo } from "./MerchantLogo";

/** CAL-1, CAL-2, CAL-5: one campaign on the calendar. */
export function CampaignCard({ campaign }: { campaign: Campaign }) {
  const previous = isUpsized(campaign) ? campaign.previous_cashback : null;
  return (
    <li className="card">
      <MerchantLogo name={campaign.merchant_name} logoUrl={campaign.logo_url} />
      <div>
        <h3>{campaign.merchant_name}</h3>
        <p className="cashback">
          {formatCashback(campaign.cashback)}
          {previous !== null && (
            <>
              {" "}
              <s className="previous">{formatCashback(previous)}</s>
            </>
          )}
        </p>
        <p className="dates">
          {formatSgt(campaign.start_at)} – {formatSgt(campaign.end_at)} SGT
        </p>
      </div>
    </li>
  );
}
