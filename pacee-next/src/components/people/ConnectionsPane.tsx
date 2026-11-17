"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  avatarGradient,
  initialsFromName,
  searchPeople,
  type DiscoverPlayer,
} from "@/lib/people";
import type { Connection } from "@/lib/profile";

type CardPerson = {
  id: string;
  name: string;
  city: string | null;
  sports: string[];
  respectScore?: number;
  reliabilityScore?: number;
  matchesPlayed?: number;
  subtitle: string;
  isNew?: boolean;
  cta: string;
};

function toConnectionCard(connection: Connection): CardPerson {
  const { partner } = connection;
  const sports = partner.sports || [];
  return {
    id: partner.id,
    name: partner.displayName || "Player",
    city: partner.city,
    sports,
    respectScore: partner.respectScore,
    reliabilityScore: partner.reliabilityScore,
    matchesPlayed: partner.matchesPlayed,
    subtitle: partner.city?.trim() || "Connected on PACEE",
    isNew: connection.isNew,
    cta: "View profile",
  };
}

function toSuggestionCard(player: DiscoverPlayer): CardPerson {
  const sports = player.sports || [];
  return {
    id: player.id,
    name: player.displayName || "Player",
    city: player.city || null,
    sports,
    respectScore: player.respectScore ?? undefined,
    reliabilityScore: player.reliabilityScore ?? undefined,
    matchesPlayed: player.matchesPlayed ?? undefined,
    subtitle: player.skillLevel?.trim() || player.city?.trim() || "On PACEE",
    cta: "View Profile",
  };
}

function matchesQuery(person: CardPerson, query: string) {
  if (!query) return true;
  const haystack = [person.name, person.city || "", person.subtitle, ...person.sports]
    .join(" ")
    .toLowerCase();
  return haystack.includes(query);
}

function scoreTone(score: number | undefined) {
  if (score == null || !Number.isFinite(score)) return "muted";
  if (score >= 4.5) return "high";
  if (score >= 3.5) return "mid";
  return "low";
}

function PersonCard({ person }: { person: CardPerson }) {
  const visibleSports = person.sports.slice(0, 3);
  const extraSports = Math.max(0, person.sports.length - visibleSports.length);
  const respect = person.respectScore;
  const tone = scoreTone(respect);

  return (
    <article className="conn-card">
      <div className="conn-card-top">
        <div className="conn-card-avatar" style={{ background: avatarGradient(person.id) }}>
          {initialsFromName(person.name)}
        </div>
        <div className="conn-card-identity">
          <div className="conn-card-name-row">
            <h3>{person.name}</h3>
            {person.isNew ? <span className="conn-card-new">New</span> : null}
          </div>
          <p className="conn-card-sub">{person.subtitle}</p>
        </div>
      </div>

      <div className="conn-card-meta">
        {respect != null ? (
          <span className={`conn-card-score ${tone}`} title="Respect score">
            ★ {Number(respect).toFixed(1)}
          </span>
        ) : null}
        {person.city ? (
          <span className="conn-card-city">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M12 21s7-5.4 7-11.2A7 7 0 1 0 5 9.8C5 15.6 12 21 12 21Z"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              <circle cx="12" cy="9.5" r="2.2" fill="currentColor" />
            </svg>
            {person.city}
          </span>
        ) : null}
      </div>

      {(person.matchesPlayed != null || person.reliabilityScore != null) && (
        <div className="conn-card-stats">
          {person.matchesPlayed != null ? (
            <span>{person.matchesPlayed} matches played</span>
          ) : null}
          {person.reliabilityScore != null ? (
            <span>{Math.round(Number(person.reliabilityScore))}% reliable</span>
          ) : null}
        </div>
      )}

      {visibleSports.length ? (
        <div className="conn-card-tags">
          {visibleSports.map((sport) => (
            <span key={sport} className="conn-card-tag">
              {sport}
            </span>
          ))}
          {extraSports > 0 ? <span className="conn-card-tag muted">+{extraSports}</span> : null}
        </div>
      ) : null}

      <div className="conn-card-foot">
        <span className="conn-card-foot-note">Ready to play</span>
        <Link className="btn btn-primary conn-card-cta" href={`/user/${person.id}`}>
          {person.cta}
        </Link>
      </div>
    </article>
  );
}

type ConnectionsPaneProps = {
  connections: Connection[];
  suggestions: DiscoverPlayer[];
  loading?: boolean;
  error?: string;
  onRetry?: () => void;
  token?: string | null;
};

function SearchNoResult({ query }: { query: string }) {
  return (
    <div className="connections-no-result" role="status">
      <div className="connections-no-result-art" aria-hidden="true">
        <svg viewBox="0 0 200 160" width="180" height="144" fill="none">
          <ellipse cx="100" cy="138" rx="48" ry="8" fill="#ddd9d0" opacity=".7" />
          <path
            d="M42 78c0-18 14-32 38-32h18c6 0 10-8 18-8h22c20 0 34 14 34 32v42c0 12-10 22-22 22H64c-12 0-22-10-22-22V78Z"
            fill="#ebe8e1"
            stroke="#b8b4aa"
            strokeWidth="2.2"
          />
          <path d="M42 86h116" stroke="#c9c5bb" strokeWidth="2" />
          <rect x="78" y="44" width="44" height="52" rx="6" fill="#f7f6f1" stroke="#b8b4aa" strokeWidth="2" />
          <circle cx="92" cy="64" r="2.2" fill="#8a8680" />
          <circle cx="108" cy="64" r="2.2" fill="#8a8680" />
          <path d="M94 78c4 5 12 5 16 0" stroke="#8a8680" strokeWidth="2" strokeLinecap="round" />
          <circle cx="132" cy="98" r="28" fill="#f7f6f1" stroke="#9a9690" strokeWidth="2.4" />
          <circle cx="132" cy="98" r="18" stroke="#9a9690" strokeWidth="2.2" />
          <path d="M146 114l16 16" stroke="#9a9690" strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="58" cy="52" r="2" fill="#d0cbc2" />
          <circle cx="168" cy="58" r="1.6" fill="#d0cbc2" />
          <path d="M54 108h6M57 105v6" stroke="#d0cbc2" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M170 88h5M172.5 85.5v5" stroke="#d0cbc2" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      </div>
      <h3 className="connections-no-result-title">No Result</h3>
      <p className="connections-no-result-copy">
        No one matched “{query}”. Try another name, city, or sport.
      </p>
    </div>
  );
}

export default function ConnectionsPane({
  connections,
  suggestions,
  loading = false,
  error = "",
  onRetry,
  token = null,
}: ConnectionsPaneProps) {
  const [query, setQuery] = useState("");
  const normalized = query.trim().toLowerCase();
  const activeSearch = normalized.length >= 2;

  const [peopleResults, setPeopleResults] = useState<DiscoverPlayer[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [searchedFor, setSearchedFor] = useState("");
  const [searchRetry, setSearchRetry] = useState(0);

  useEffect(() => {
    if (!activeSearch || !token) return;

    let cancelled = false;
    const requestQuery = query.trim();
    const handle = window.setTimeout(() => {
      setSearchLoading(true);
      setSearchError(null);
      void searchPeople(token, requestQuery)
        .then((players) => {
          if (cancelled) return;
          setPeopleResults(players);
          setSearchedFor(requestQuery.toLowerCase());
          setSearchLoading(false);
        })
        .catch((err: unknown) => {
          if (cancelled) return;
          setPeopleResults([]);
          setSearchedFor(requestQuery.toLowerCase());
          setSearchLoading(false);
          setSearchError(err instanceof Error ? err.message : "Search failed");
        });
    }, 300);

    return () => {
      cancelled = true;
      window.clearTimeout(handle);
    };
  }, [activeSearch, token, query, searchRetry]);

  const connectionCards = useMemo(
    () => connections.map(toConnectionCard).filter((person) => matchesQuery(person, normalized)),
    [connections, normalized],
  );

  const suggestionCards = useMemo(() => {
    const connectedIds = new Set(connections.map((row) => row.partner.id));
    return suggestions
      .filter((player) => !connectedIds.has(player.id))
      .map(toSuggestionCard)
      .filter((person) => matchesQuery(person, normalized))
      .slice(0, 12);
  }, [connections, suggestions, normalized]);

  const resultsStale = !activeSearch || searchedFor !== normalized;
  const visibleSearchError = resultsStale ? null : searchError;
  const visibleSearchLoading = activeSearch && (searchLoading || resultsStale);

  const peopleCards = useMemo(() => {
    if (!activeSearch || resultsStale) return [];
    const connectedIds = new Set(connectionCards.map((person) => person.id));
    return peopleResults
      .filter((player) => !connectedIds.has(player.id))
      .map(toSuggestionCard);
  }, [activeSearch, connectionCards, peopleResults, resultsStale]);

  const emptyConnections = connections.length === 0;
  // Always offer nearby suggestions under the connections list (not only when empty).
  const showSuggestions = !activeSearch;
  const searchMiss =
    activeSearch &&
    !visibleSearchLoading &&
    !visibleSearchError &&
    connectionCards.length === 0 &&
    peopleCards.length === 0;

  if (loading) {
    return <div className="people-loading">Loading connections…</div>;
  }

  return (
    <div className="connections-pane">
      {error ? (
        <div className="connections-section" role="alert">
          <p className="connections-empty-copy">{error}</p>
          {onRetry ? <button type="button" className="btn btn-primary" onClick={onRetry}>Try again</button> : null}
        </div>
      ) : null}
      <div className="connections-search-wrap">
        <label className="connections-search">
          <svg
            className="connections-search-icon"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.8" />
            <path
              d="M20 20l-3.5-3.5"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </svg>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Find friends or make new ones"
            aria-label="Find friends or make new ones"
            autoComplete="off"
            maxLength={60}
          />
        </label>
      </div>

      {searchMiss ? (
        <SearchNoResult query={query.trim()} />
      ) : (
        <>
          {!emptyConnections || (activeSearch && connectionCards.length > 0) ? (
            connectionCards.length > 0 ? (
              <div className="connections-section">
                <div className="connections-section-head">
                  <h2 className="connections-section-title">Your connections</h2>
                  <span className="connections-count">
                    {activeSearch ? connectionCards.length : connections.length}
                  </span>
                </div>
                <div className="connections-grid">
                  {connectionCards.map((person) => (
                    <PersonCard key={person.id} person={person} />
                  ))}
                </div>
              </div>
            ) : null
          ) : !activeSearch ? (
            <div className="connections-section">
              <div className="connections-section-head">
                <h2 className="connections-section-title">No connections yet</h2>
              </div>
              <p className="connections-empty-copy">
                When someone accepts your Play Call, they’ll show up here. Meanwhile, meet a few
                people nearby.
              </p>
            </div>
          ) : null}

          {activeSearch ? (
            <div className="connections-section">
              <div className="connections-section-head">
                <h2 className="connections-section-title">People</h2>
                {!visibleSearchLoading && !visibleSearchError && peopleCards.length ? (
                  <span className="connections-count">{peopleCards.length}</span>
                ) : null}
              </div>
              {visibleSearchLoading ? (
                <p className="connections-empty-copy">Searching…</p>
              ) : visibleSearchError ? (
                <div role="alert">
                  <p className="connections-empty-copy">Couldn’t search people right now. Try again.</p>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => {
                      setSearchError(null);
                      setSearchedFor("");
                      setSearchRetry((attempt) => attempt + 1);
                    }}
                  >
                    Retry search
                  </button>
                </div>
              ) : peopleCards.length ? (
                <div className="connections-grid">
                  {peopleCards.map((person) => (
                    <PersonCard key={person.id} person={person} />
                  ))}
                </div>
              ) : connectionCards.length > 0 ? (
                <p className="connections-empty-copy">No other people matched that name.</p>
              ) : null}
            </div>
          ) : null}

          {showSuggestions ? (
            <div className="connections-section">
              <div className="connections-section-head">
                <h2 className="connections-section-title">Best for you</h2>
                {suggestionCards.length ? (
                  <span className="connections-count">{suggestionCards.length}</span>
                ) : null}
              </div>
              {suggestionCards.length ? (
                <div className="connections-grid">
                  {suggestionCards.map((person) => (
                    <PersonCard key={person.id} person={person} />
                  ))}
                </div>
              ) : (
                <p className="connections-empty-copy">No suggestions right now — try Discover.</p>
              )}
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
