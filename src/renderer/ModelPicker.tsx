import React, { useEffect, useRef, useState } from "react";
import type { Agent, ProviderSetting } from "../shared";
import { Icon } from "./ui";
import { mergeModels, suggestedModels } from "../model-catalog";

const catalogs = new Map<string, { id: string; name: string }[]>();
export function ModelPicker({
  agent,
  value,
  provider,
  pl,
  disabled,
  onChange,
}: {
  agent: Agent;
  value: string;
  provider?: ProviderSetting;
  pl: boolean;
  disabled?: boolean;
  onChange: (value: string) => void;
}) {
  const key = JSON.stringify([
    agent,
    provider?.command,
    provider?.args,
    provider?.profile,
    provider?.model,
    provider?.lastCheck?.observedAt,
  ]);
  const [storedModels, setModels] = useState(catalogs.get(key) ?? []);
  const [modelKey, setModelKey] = useState(key);
  const liveModels = modelKey === key ? storedModels : (catalogs.get(key) ?? []);
  // Live catalogs win; curated current models fill the list when discovery is slow or unavailable.
  const models = mergeModels(liveModels, suggestedModels(agent, pl ? "pl" : "en"));
  const live = models.filter((m) => !m.suggested);
  const suggested = models.filter((m) => m.suggested);
  const [loading, setLoading] = useState(false),
    [problem, setProblem] = useState(false);
  const [custom, setCustom] = useState(false);
  const generation = useRef(0);
  const attempted = useRef(new Set<string>());
  const change = useRef(onChange); change.current = onChange;
  useEffect(() => {
    if (value || disabled || custom) return;
    // Curated suggestions are only offered, never committed: an empty value
    // means the provider default until the user or the live catalog decides.
    const selected = provider?.model || liveModels[0]?.id;
    if (selected) change.current(selected);
  }, [value, disabled, custom, provider?.model, liveModels]);
  useEffect(() => {
    generation.current++;
    setModelKey(key);
    setModels(catalogs.get(key) ?? []);
    setCustom(false);
    setProblem(false);
    setLoading(false);
    const connection = JSON.stringify([agent, provider?.command, provider?.args, provider?.profile]);
    if (provider?.configured && !catalogs.has(key) && !provider.model && !attempted.current.has(connection)) {
      attempted.current.add(connection); void refresh();
    }
    return () => {
      generation.current++;
    };
  }, [key]);
  async function refresh() {
    const epoch = generation.current;
    setLoading(true);
    setProblem(false);
    try {
      const health = await window.agenting!.providerCheck!({ agent });
      catalogs.set(key, health.models);
      if (epoch === generation.current) {
        setModels(health.models);
        setProblem(health.state !== "connected");
      }
    } catch {
      if (epoch === generation.current) setProblem(true);
    } finally {
      if (epoch === generation.current) setLoading(false);
    }
  }
  const label = pl ? "Model rozmowy" : "Conversation model";
  // Only Hermes refuses to start without an explicit model; others fall back to the provider default.
  const requiresModel = agent === "hermes";
  return (
    <div className="model-picker">
      <Icon name="spark" />
      {custom ? (
        <input
          aria-label={label}
          value={value}
          maxLength={240}
          disabled={disabled}
          placeholder={pl ? "Identyfikator modelu" : "Model ID"}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <select
          aria-label={label}
          value={value}
          disabled={disabled}
          onFocus={() => {
            if (provider?.configured && !catalogs.has(key) && !loading)
              void refresh();
          }}
          onChange={(e) => {
            if (e.target.value === "__custom__") setCustom(true);
            else onChange(e.target.value);
          }}
        >
          {(!value || !requiresModel) && (
            <option value="" disabled={requiresModel}>
              {loading
                ? (pl ? "Wczytuję modele…" : "Loading models…")
                : requiresModel
                  ? (pl ? "Wybierz model…" : "Choose a model…")
                  : (pl ? "Domyślny model dostawcy" : "Provider default model")}
            </option>
          )}
          {value && !models.some((m) => m.id === value) && (
            <option value={value}>{value}</option>
          )}
          {live.length > 0 && (
            <optgroup label={pl ? "Z połączenia" : "From connection"}>
              {live.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </optgroup>
          )}
          {suggested.length > 0 && (
            <optgroup label={pl ? "Polecane (aktualne)" : "Recommended (current)"}>
              {suggested.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </optgroup>
          )}
          <option value="__custom__">
            {pl ? "Własny identyfikator…" : "Custom model ID…"}
          </option>
        </select>
      )}
      <button
        type="button"
        className="composer-tool"
        disabled={disabled || loading || !provider?.configured}
        aria-label={pl ? "Odśwież modele" : "Refresh models"}
        title={
          problem
            ? pl
              ? "Odczyt modeli nie powiódł się. Ponów lub wpisz identyfikator."
              : "Could not read models. Retry or enter an ID."
            : pl
              ? "Pobierz modele z połączenia"
              : "Load models from connection"
        }
        onClick={() => void refresh()}
      >
        <Icon name="refresh" className={loading ? "spin" : ""} />
      </button>
      {custom && (
        <button
          type="button"
          className="composer-tool"
          disabled={disabled}
          aria-label={pl ? "Wybierz model z listy" : "Choose model from list"}
          onClick={() => {
            setCustom(false);
            onChange("");
          }}
        >
          <Icon name="close" />
        </button>
      )}
      {problem && (
        <span role="status" className="model-warning">
          {suggested.length
            ? (pl ? "Brak katalogu · pokazuję polecane" : "No catalog · showing recommended")
            : (pl ? "Brak katalogu" : "Catalog unavailable")}
        </span>
      )}
    </div>
  );
}
