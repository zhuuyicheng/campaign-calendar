import type { Campaign, CampaignInput, Cashback, CashbackType } from "../domain/campaign";
import { isUpsized } from "../domain/cashback";
import { isoToSgtInput, sgtInputToIso } from "../domain/time";

/**
 * What the CMS form holds: exactly what was typed, so a rejected save keeps it (CMS-4).
 * Nothing here validates; the server does (A13).
 */
export interface FormState {
  merchant_name: string;
  logo_url: string;
  cashback_type: CashbackType;
  cashback_value: string;
  cashback_up_to: boolean;
  upsized: boolean;
  previous_type: CashbackType;
  previous_value: string;
  previous_up_to: boolean;
  /** SGT wall clock, as a datetime-local input holds it (CMS-3). */
  start_at: string;
  end_at: string;
}

export function emptyForm(): FormState {
  return {
    merchant_name: "",
    logo_url: "",
    cashback_type: "percent",
    cashback_value: "",
    cashback_up_to: false,
    upsized: false,
    previous_type: "percent",
    previous_value: "",
    previous_up_to: false,
    start_at: "",
    end_at: "",
  };
}

/** The edit form for a stored campaign; its times as SGT wall clocks (CMS-3). */
export function formFromCampaign(campaign: Campaign): FormState {
  const previous = isUpsized(campaign) ? campaign.previous_cashback : null;
  return {
    merchant_name: campaign.merchant_name,
    logo_url: campaign.logo_url ?? "",
    cashback_type: campaign.cashback.type,
    cashback_value: String(campaign.cashback.value),
    cashback_up_to: campaign.cashback.up_to,
    upsized: previous !== null,
    previous_type: previous?.type ?? "percent",
    previous_value: previous === null ? "" : String(previous.value),
    previous_up_to: previous?.up_to ?? false,
    start_at: isoToSgtInput(campaign.start_at),
    end_at: isoToSgtInput(campaign.end_at),
  };
}

/** The body a form sends. `null` for a blank number, so the server names that field instead of seeing 0. */
type CashbackBody = Omit<Cashback, "value"> & { value: number | null };
export type CampaignBody = Omit<CampaignInput, "cashback" | "previous_cashback"> & {
  cashback: CashbackBody;
  previous_cashback: CashbackBody | null;
};

function numberOrNull(text: string): number | null {
  return text.trim() === "" ? null : Number(text);
}

/** The request body for POST or PUT. Blank logo → null (A6); times sent as SGT (CMS-3). */
export function formToInput(form: FormState): CampaignBody {
  return {
    merchant_name: form.merchant_name,
    logo_url: form.logo_url.trim() === "" ? null : form.logo_url.trim(),
    cashback: { type: form.cashback_type, value: numberOrNull(form.cashback_value), up_to: form.cashback_up_to },
    previous_cashback: form.upsized
      ? { type: form.previous_type, value: numberOrNull(form.previous_value), up_to: form.previous_up_to }
      : null,
    start_at: sgtInputToIso(form.start_at),
    end_at: sgtInputToIso(form.end_at),
  };
}
