import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import type { Campaign, CashbackType } from "../domain/campaign";
import { formatCashback } from "../domain/cashback";
import { formatSgt } from "../domain/time";
import { emptyForm, formFromCampaign, formToInput, type FormState } from "./campaign-form";
import {
  ApiError,
  createCampaign,
  deleteCampaign,
  errorMessage,
  listCampaigns,
  updateCampaign,
} from "./campaigns-api";

/** One labelled input with the server's message for its dot path beside it (CMS-4). */
function Field({ label, error, children }: { label: string; error: string | undefined; children: ReactNode }) {
  return (
    <div className="field">
      <label>
        <span className="label">{label}</span>
        {children}
      </label>
      {error !== undefined && <span className="error">{error}</span>}
    </div>
  );
}

function TypeSelect({ value, onChange }: { value: CashbackType; onChange: (type: CashbackType) => void }) {
  return (
    <select value={value} onChange={(event) => onChange(event.target.value === "fixed" ? "fixed" : "percent")}>
      <option value="percent">Percent (%)</option>
      <option value="fixed">Fixed (S$)</option>
    </select>
  );
}

/** The staff CMS at `/cms`: the list (CMS-1) and one form for create and edit (CMS-2 to CMS-5). */
export function CmsPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [listError, setListError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Campaign | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  async function reload() {
    try {
      setCampaigns(await listCampaigns());
      setListError(null);
    } catch (error) {
      setListError(errorMessage(error));
    }
  }

  useEffect(() => {
    void reload();
  }, []);

  function startForm(campaign: Campaign | null) {
    setEditing(campaign);
    setForm(campaign === null ? emptyForm() : formFromCampaign(campaign));
    setFormError(null);
    setFieldErrors({});
  }

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    try {
      const body = formToInput(form);
      if (editing === null) await createCampaign(body);
      else await updateCampaign(editing.id, body);
      startForm(null);
      await reload();
    } catch (error) {
      // CMS-4: keep what was typed; show each field's message beside it.
      setFormError(errorMessage(error));
      setFieldErrors(error instanceof ApiError ? error.fields : {});
    } finally {
      setSaving(false);
    }
  }

  async function remove(campaign: Campaign) {
    // CMS-5, A14: permanent after a browser confirm.
    if (!window.confirm(`Delete "${campaign.merchant_name}"? This cannot be undone.`)) return;
    let failure: string | null = null;
    try {
      await deleteCampaign(campaign.id);
      if (editing?.id === campaign.id) startForm(null);
    } catch (error) {
      failure = errorMessage(error);
    }
    await reload();
    if (failure !== null) setListError(failure);
  }

  return (
    <main>
      <nav>
        <a href="/">Shopper calendar</a>
      </nav>
      <h1>Campaigns CMS</h1>
      {listError !== null && <p className="error">{listError}</p>}
      <table>
        <thead>
          <tr>
            <th>Merchant</th>
            <th>Cashback</th>
            <th>Start (SGT)</th>
            <th>End (SGT)</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {campaigns.map((campaign) => (
            <tr key={campaign.id}>
              <td>{campaign.merchant_name}</td>
              <td>{formatCashback(campaign.cashback)}</td>
              <td>{formatSgt(campaign.start_at)}</td>
              <td>{formatSgt(campaign.end_at)}</td>
              <td>
                <button type="button" onClick={() => startForm(campaign)}>
                  Edit
                </button>{" "}
                <button type="button" onClick={() => void remove(campaign)}>
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* noValidate: the browser never blocks a save, so the server can name every failing field (A13). */}
      <form className="campaign-form" noValidate onSubmit={(event) => void save(event)}>
        <h2>{editing === null ? "New campaign" : `Edit ${editing.merchant_name}`}</h2>
        {formError !== null && <p className="error">{formError}</p>}

        <Field label="Merchant name" error={fieldErrors["merchant_name"]}>
          <input value={form.merchant_name} onChange={(e) => update("merchant_name", e.target.value)} />
        </Field>
        <Field label="Logo URL (optional)" error={fieldErrors["logo_url"]}>
          <input value={form.logo_url} onChange={(e) => update("logo_url", e.target.value)} />
        </Field>

        <fieldset>
          <legend>Cashback</legend>
          <Field label="Type" error={fieldErrors["cashback.type"]}>
            <TypeSelect value={form.cashback_type} onChange={(type) => update("cashback_type", type)} />
          </Field>
          <Field label="Value" error={fieldErrors["cashback.value"]}>
            <input
              type="number"
              step="any"
              value={form.cashback_value}
              onChange={(e) => update("cashback_value", e.target.value)}
            />
          </Field>
          <Field label="Up to" error={fieldErrors["cashback.up_to"]}>
            <input
              type="checkbox"
              checked={form.cashback_up_to}
              onChange={(e) => update("cashback_up_to", e.target.checked)}
            />
          </Field>
        </fieldset>

        <Field label="Upsized" error={fieldErrors["previous_cashback"]}>
          <input type="checkbox" checked={form.upsized} onChange={(e) => update("upsized", e.target.checked)} />
        </Field>
        {form.upsized && (
          <fieldset>
            <legend>Previous cashback</legend>
            <Field label="Type" error={fieldErrors["previous_cashback.type"]}>
              <TypeSelect value={form.previous_type} onChange={(type) => update("previous_type", type)} />
            </Field>
            <Field label="Value" error={fieldErrors["previous_cashback.value"]}>
              <input
                type="number"
                step="any"
                value={form.previous_value}
                onChange={(e) => update("previous_value", e.target.value)}
              />
            </Field>
            <Field label="Up to" error={fieldErrors["previous_cashback.up_to"]}>
              <input
                type="checkbox"
                checked={form.previous_up_to}
                onChange={(e) => update("previous_up_to", e.target.checked)}
              />
            </Field>
          </fieldset>
        )}

        <Field label="Start (SGT)" error={fieldErrors["start_at"]}>
          <input
            type="datetime-local"
            step="1"
            value={form.start_at}
            onChange={(e) => update("start_at", e.target.value)}
          />
        </Field>
        <Field label="End (SGT)" error={fieldErrors["end_at"]}>
          <input type="datetime-local" step="1" value={form.end_at} onChange={(e) => update("end_at", e.target.value)} />
        </Field>

        <div className="actions">
          <button type="submit" disabled={saving}>
            {editing === null ? "Create campaign" : "Save changes"}
          </button>
          {editing !== null && (
            <button type="button" onClick={() => startForm(null)}>
              Cancel
            </button>
          )}
        </div>
      </form>
    </main>
  );
}
