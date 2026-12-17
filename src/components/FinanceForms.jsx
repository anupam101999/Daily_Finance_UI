import React, { useEffect, useState } from "react";
import { Banknote, Plus } from "lucide-react";
import { searchFinanceInstruments } from "../services/financeStore";

export function AssetForm({ form, setForm, onSubmit, busy, editing, onCancel, exchangeOptions }) {
  const [suggestions, setSuggestions] = useState([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);

  useEffect(() => {
    const query = String(form.stockName || "").trim();
    if (query.length < 2) {
      setSuggestions([]);
      setSearching(false);
      setSearchError("");
      return undefined;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setSearching(true);
      setSearchError("");
      try {
        const result = await searchFinanceInstruments(query);
        if (!cancelled) setSuggestions(result.instruments);
      } catch (error) {
        if (!cancelled) {
          setSuggestions([]);
          setSearchError(error.message || "Instrument search is unavailable.");
        }
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [form.stockName]);

  function chooseInstrument(instrument) {
    setForm({ ...form, stockName: instrument.name, symbol: instrument.symbol, exchange: instrument.exchange });
    setSuggestionsOpen(false);
    setSuggestions([]);
    setSearchError("");
  }

  return (
    <form className="asset-form" onSubmit={onSubmit}>
      <div className="instrument-autocomplete full-field">
        <input
          value={form.stockName}
          onChange={(event) => { setForm({ ...form, stockName: event.target.value }); setSuggestionsOpen(true); }}
          onFocus={() => setSuggestionsOpen(true)}
          onBlur={() => setTimeout(() => setSuggestionsOpen(false), 120)}
          placeholder="Company / investment name"
          autoComplete="off"
          role="combobox"
          aria-expanded={suggestionsOpen && suggestions.length > 0}
          aria-controls="investment-instrument-options"
          required
        />
        {suggestionsOpen && (searching || searchError || suggestions.length > 0) ? (
          <div className="instrument-search-menu" id="investment-instrument-options" role="listbox">
            {searching ? <div className="instrument-search-status">Searching instruments…</div> : null}
            {!searching && searchError ? <div className="instrument-search-status">Search unavailable. You can enter the symbol and exchange manually.</div> : null}
            {!searching && !searchError && suggestions.length === 0 ? <div className="instrument-search-status">No matching stocks. Enter the symbol and exchange manually.</div> : null}
            {suggestions.map((instrument) => (
              <button
                type="button"
                role="option"
                aria-selected="false"
                className="instrument-search-option"
                key={`${instrument.symbol}:${instrument.exchange}`}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => chooseInstrument(instrument)}
              >
                <span><b>{instrument.name}</b><small>{instrument.symbol} · {instrument.exchange}</small></span>
                <em>{instrument.type === "MUTUALFUND" ? "Fund" : instrument.type === "ETF" ? "ETF" : "Stock"}</em>
              </button>
            ))}
          </div>
        ) : null}
        <small className="instrument-manual-hint">Choose a match to fill its symbol and exchange, or enter them manually.</small>
      </div>
      <input type="date" value={form.purchaseDate} onChange={(event) => setForm({ ...form, purchaseDate: event.target.value })} required />
      <input value={form.symbol} onChange={(event) => setForm({ ...form, symbol: event.target.value.toUpperCase() })} placeholder="Symbol" required />
      <select value={form.exchange} onChange={(event) => setForm({ ...form, exchange: event.target.value })} required>
        {exchangeOptions.map((exchange) => <option key={exchange} value={exchange}>{exchange}</option>)}
      </select>
      <input value={form.quantity} onChange={(event) => setForm({ ...form, quantity: event.target.value })} placeholder="Units bought" type="number" min="0" step="0.000001" required />
      <input value={form.averagePrice} onChange={(event) => setForm({ ...form, averagePrice: event.target.value })} placeholder="Buy price per unit" type="number" min="0" step="0.00001" required />
      <input value={form.charges} onChange={(event) => setForm({ ...form, charges: event.target.value })} placeholder="Brokerage / charges" type="number" min="0" step="0.000001" />
      <input value={form.sector} onChange={(event) => setForm({ ...form, sector: event.target.value })} placeholder="Sector (optional)" />
      <textarea value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} placeholder="Notes" />
      <div className="button-row">
        <button disabled={busy}><Plus size={16} /> {editing ? "Save" : "Add"}</button>
        {editing ? <button type="button" className="ghost" onClick={onCancel}>Cancel</button> : null}
      </div>
    </form>
  );
}

export function SaleForm({ form, setForm, onSubmit, onCancel, busy, maxQuantity }) {
  return (
    <form className="asset-form" onSubmit={onSubmit}>
      <input type="date" value={form.sellDate} onChange={(event) => setForm({ ...form, sellDate: event.target.value })} required />
      <input value={form.quantity} onChange={(event) => setForm({ ...form, quantity: event.target.value })} placeholder="Units sold" type="number" min="0" max={maxQuantity} step="0.000001" required />
      <input value={form.sellPrice} onChange={(event) => setForm({ ...form, sellPrice: event.target.value })} placeholder="Sell price per unit" type="number" min="0" step="0.00001" required />
      <input value={form.charges} onChange={(event) => setForm({ ...form, charges: event.target.value })} placeholder="Brokerage / charges" type="number" min="0" step="0.000001" />
      <textarea value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} placeholder="Notes" />
      <div className="button-row">
        <button disabled={busy}>Record sale</button>
        <button type="button" className="ghost" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

export function DividendForm({ form, setForm, assets, onSubmit, onCancel, busy }) {
  const [assetSearch, setAssetSearch] = useState("");
  if (!assets.length) {
    return <div className="empty">No open holdings available for dividend entry.<div className="button-row empty-actions"><button type="button" className="ghost" onClick={onCancel}>Close</button></div></div>;
  }
  const filteredAssets = assets.filter((asset) => `${asset.name} ${asset.symbol} ${asset.exchange}`.toLowerCase().includes(assetSearch.trim().toLowerCase()));
  const selectedAsset = assets.find((asset) => asset.id === form.assetId);
  const visibleAssets = selectedAsset && !filteredAssets.some((asset) => asset.id === selectedAsset.id)
    ? [selectedAsset, ...filteredAssets]
    : filteredAssets;
  return (
    <form className="asset-form" onSubmit={onSubmit}>
      <input value={assetSearch} onChange={(event) => setAssetSearch(event.target.value)} placeholder="Search your held stocks" autoComplete="off" />
      <select value={form.assetId} onChange={(event) => setForm({ ...form, assetId: event.target.value })} required>
        <option value="" disabled>Select held stock</option>
        {visibleAssets.map((asset) => <option key={asset.id} value={asset.id}>{asset.name} ({asset.symbol}:{asset.exchange}) - Qty {formatNumber(asset.quantity)}</option>)}
      </select>
      {assetSearch && !filteredAssets.length ? <small className="instrument-manual-hint">No held investment matches “{assetSearch}”. Add it as an investment first.</small> : null}
      <input type="date" value={form.dividendDate} onChange={(event) => setForm({ ...form, dividendDate: event.target.value })} required />
      <input value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} placeholder="Dividend amount received" type="number" min="0" step="0.000001" required />
      <textarea value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} placeholder="Notes" />
      <div className="button-row"><button disabled={busy}><Banknote size={16} /> Add dividend</button><button type="button" className="ghost" onClick={onCancel}>Cancel</button></div>
    </form>
  );
}

export function TransactionForm({ form, setForm, assets, onSubmit, onCancel, busy }) {
  return (
    <form className="asset-form transaction-form" onSubmit={onSubmit}>
      <Field label="Investment"><select value={form.assetId} onChange={(event) => setForm({ ...form, assetId: event.target.value })} required><option value="" disabled>Select asset</option>{assets.map((asset) => <option key={asset.id} value={asset.id}>{asset.symbol}:{asset.exchange}</option>)}</select></Field>
      <Field label="Transaction type"><select value={form.transactionType} onChange={(event) => setForm({ ...form, transactionType: event.target.value })} required><option value="buy">Buy</option><option value="sell">Sell</option><option value="dividend">Dividend</option><option value="fee">Fee</option></select></Field>
      <Field label="Transaction date"><input type="date" value={form.transactionDate} onChange={(event) => setForm({ ...form, transactionDate: event.target.value })} required /></Field>
      <Field label="Units"><input value={form.quantity} onChange={(event) => setForm({ ...form, quantity: event.target.value })} type="number" min="0" step="0.000001" required /></Field>
      <Field label="Price or amount"><input value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} type="number" min="0" step="0.000001" required /></Field>
      <Field label="Brokerage / charges"><input value={form.charges} onChange={(event) => setForm({ ...form, charges: event.target.value })} type="number" min="0" step="0.000001" /></Field>
      <Field label="Sector (optional)" full><input value={form.sector} onChange={(event) => setForm({ ...form, sector: event.target.value })} placeholder="Enter sector manually" /></Field>
      <Field label="Notes" full><textarea value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} placeholder="Optional notes" /></Field>
      <div className="button-row"><button disabled={busy}>Save</button><button type="button" className="ghost" onClick={onCancel}>Cancel</button></div>
    </form>
  );
}

function Field({ label, full = false, children }) {
  return <label className={full ? "form-field full-field" : "form-field"}><span>{label}</span>{children}</label>;
}

function formatNumber(value) {
  return Number(value || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 });
}
