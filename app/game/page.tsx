"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  advanceTurn,
  createGame,
  GameAction,
  GameNation,
  GameState,
  isGameState,
  runAction,
} from "./model";
import "./game.css";

const SAVE_KEY = "civil-war-ww3-browser-campaign";
const sections = ["Overview", "World map", "Economy", "Diplomacy", "Research", "Decisions"];

function Metric({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <article className="game-metric">
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{note}</small>
    </article>
  );
}

function Meter({ label, value }: { label: string; value: number }) {
  return (
    <div className="meter-row">
      <div><span>{label}</span><b>{value}</b></div>
      <div className="meter-track"><span style={{ width: `${value}%` }} /></div>
    </div>
  );
}

function ActionCard({
  title,
  detail,
  cost,
  onClick,
  disabled,
}: {
  title: string;
  detail: string;
  cost: string;
  onClick: () => void;
  disabled: boolean;
}) {
  return (
    <article className="game-action-card">
      <div><h3>{title}</h3><p>{detail}</p></div>
      <div className="action-control"><span>{cost}</span><button onClick={onClick} disabled={disabled}>Choose</button></div>
    </article>
  );
}

export default function GamePage() {
  const [game, setGame] = useState<GameState | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [section, setSection] = useState("Overview");
  const [targetName, setTargetName] = useState("");
  const [notice, setNotice] = useState("");
  const [nationName, setNationName] = useState("Aster Republic");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(SAVE_KEY);
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (isGameState(parsed)) {
          // Restore the browser-local campaign after hydration.
          // eslint-disable-next-line react-hooks/set-state-in-effect
          setGame(parsed);
        }
      }
    } catch (error) {
      console.error("Could not load browser campaign", error);
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      if (game) localStorage.setItem(SAVE_KEY, JSON.stringify(game));
      else localStorage.removeItem(SAVE_KEY);
    } catch (error) {
      console.error("Could not save browser campaign", error);
      // Report a browser storage failure to the active campaign UI.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setNotice("Browser storage is unavailable; this campaign may not persist.");
    }
  }, [game, loaded]);

  const player = useMemo(
    () => game?.nations.find((nation) => nation.name === game.playerNation),
    [game],
  );
  const targets = game?.nations.filter((nation) => nation.name !== game.playerNation) ?? [];
  const selectedTarget = targets.find((nation) => nation.name === targetName) ?? targets[0];

  function startCampaign(name = nationName) {
    const next = createGame(name);
    setGame(next);
    setSection("Overview");
    setNotice(`Campaign started as ${name}.`);
  }

  function beginNewCampaign() {
    if (game && !window.confirm("Start a new campaign? This replaces the browser's saved campaign.")) return;
    setGame(null);
    setSection("Overview");
    setNotice("");
  }

  function act(action: GameAction, target?: string) {
    if (!game) return;
    const result = runAction(game, action, target);
    setGame(result.state);
    setNotice(result.message);
  }

  function endTurn() {
    if (!game) return;
    const result = advanceTurn(game);
    setGame(result.state);
    setNotice(result.state.complete ? result.state.ending : result.message);
  }

  function setTarget(nation: GameNation) {
    setTargetName(nation.name);
    setSection("Diplomacy");
  }

  if (!loaded) {
    return <main className="game-loading">Opening campaign…</main>;
  }

  if (!game || !player) {
    return (
      <main className="game-start">
        <div className="game-start-top"><Link href="/">← Back to GPT Chat</Link><span>VB.NET desktop build also included</span></div>
        <section className="game-start-card">
          <div className="game-eyebrow"><span className="pulse-dot" /> FICTIONAL GLOBAL STRATEGY</div>
          <div className="game-title">CIVIL WAR<br /><span>WW3</span></div>
          <p className="game-start-copy">The world is at a crossroads. Guide a fictional nation through a period of instability with diplomacy, public investment, and careful decisions.</p>
          <label htmlFor="nation-choice">Choose your nation</label>
          <select id="nation-choice" value={nationName} onChange={(event) => setNationName(event.target.value)}>
            <option>Aster Republic</option>
            <option>Solara Federation</option>
            <option>Vesper Union</option>
            <option>Calder Commonwealth</option>
          </select>
          <button className="game-primary start-button" onClick={() => startCampaign()}>Start campaign <span>→</span></button>
          <small>Single-player · Turn-based · All nations and events are fictional</small>
        </section>
      </main>
    );
  }

  const relationAverage = Math.round(
    Object.values(player.relations).reduce((sum, relation) => sum + relation, 0) /
      Math.max(1, Object.keys(player.relations).length),
  );

  return (
    <main className="strategy-shell">
      <aside className="strategy-sidebar">
        <Link className="strategy-brand" href="/game"><span className="strategy-emblem">✳</span><span>MERIDIAN<br /><small>STRATEGIC DESK</small></span></Link>
        <div className="campaign-chip"><span className="pulse-dot" /> CAMPAIGN ACTIVE</div>
        <p className="strategy-label">COMMAND</p>
        <nav className="strategy-nav" aria-label="Game sections">
          {sections.map((item, index) => (
            <button key={item} className={section === item ? "active" : ""} onClick={() => setSection(item)} aria-pressed={section === item}>
              <span className="nav-index">0{index + 1}</span>{item}
            </button>
          ))}
        </nav>
        <div className="side-country">
          <span className="mini-label">GOVERNING</span>
          <strong>{player.name}</strong>
          <span>{player.faction}</span>
        </div>
        <div className="strategy-bottom">
          <span className="save-state"><i /> AUTO-SAVED LOCALLY</span>
          <button onClick={beginNewCampaign}>＋ New campaign</button>
          <Link href="/">← GPT Chat</Link>
        </div>
      </aside>

      <section className="strategy-main">
        <header className="strategy-topbar">
          <div><span className="top-kicker">GLOBAL SITUATION / TURN {String(game.turn).padStart(2, "0")}</span><h1>{section}</h1></div>
          <div className="top-actions">
            <span className="turn-pill">YEAR 20XX <b>·</b> TURN {game.turn}</span>
            <button className="game-primary" onClick={endTurn} disabled={game.complete}>End turn <span>→</span></button>
          </div>
        </header>

        <div className="strategy-content">
          {notice && <div className="game-notice" role="status">{notice}</div>}
          {game.complete && <div className="ending-banner"><span>CAMPAIGN CONCLUSION</span><strong>{game.ending}</strong></div>}

          {section === "Overview" && <Overview game={game} player={player} relationAverage={relationAverage} />}
          {section === "World map" && <WorldMap game={game} player={player} onSelect={setTarget} />}
          {section === "Economy" && <Economy player={player} act={act} disabled={game.complete} />}
          {section === "Diplomacy" && (
            <Diplomacy
              targets={targets}
              selected={selectedTarget}
              player={player}
              onSelect={(event) => setTargetName(event.target.value)}
              act={act}
              disabled={game.complete}
            />
          )}
          {section === "Research" && <Research player={player} act={act} disabled={game.complete} />}
          {section === "Decisions" && <Decisions act={act} disabled={game.complete} />}
        </div>
      </section>
    </main>
  );
}

function Overview({ game, player, relationAverage }: { game: GameState; player: GameNation; relationAverage: number }) {
  return (
    <>
      <section className="overview-hero">
        <div><span className="mini-label">NATIONAL BRIEFING / {player.capital.toUpperCase()}</span><h2>{player.name}</h2><p>{player.profile}</p></div>
        <div className="hero-seal">✳<small>{player.faction}</small></div>
      </section>
      <div className="metrics-grid">
        <Metric label="Treasury" value={`${player.treasury} CR`} note="Available budget" />
        <Metric label="Economy" value={`${player.economy}`} note="Economic strength / 100" />
        <Metric label="Stability" value={`${player.stability}`} note="Institutional confidence" />
        <Metric label="Public support" value={`${player.publicSupport}`} note="Government approval" />
        <Metric label="Infrastructure" value={`${player.infrastructure}`} note="National development" />
        <Metric label="Diplomacy" value={`${relationAverage}`} note="Average relations" />
      </div>
      <div className="overview-columns">
        <section className="game-panel">
          <div className="panel-heading"><div><span className="mini-label">REGIONAL OUTLOOK</span><h3>The Meridian region</h3></div><span className="outline-tag">4 NATIONS</span></div>
          <div className="mini-map">
            <div className="map-grid-lines" />
            {game.nations.map((nation, index) => (
              <div className={`map-node node-${index + 1} ${nation.name === player.name ? "player-node" : ""}`} key={nation.name}>
                <i /><b>{nation.name}</b><small>{nation.capital}</small>
              </div>
            ))}
            <span className="map-caption">FICTIONAL WORLD / NOT TO SCALE</span>
          </div>
        </section>
        <section className="game-panel report-panel">
          <div className="panel-heading"><div><span className="mini-label">RECENT DEVELOPMENTS</span><h3>Situation reports</h3></div></div>
          <div className="event-list">
            {game.events.slice(0, 5).map((event, index) => <p key={`${index}-${event}`}><i />{event}</p>)}
          </div>
        </section>
      </div>
    </>
  );
}

function WorldMap({ game, player, onSelect }: { game: GameState; player: GameNation; onSelect: (nation: GameNation) => void }) {
  return (
    <section className="game-panel full-panel">
      <div className="panel-heading"><div><span className="mini-label">SCHEMATIC VIEW / FICTIONAL GEOGRAPHY</span><h2>Regional map</h2></div><span className="outline-tag">MERIDIAN REGION</span></div>
      <p className="section-lead">Explore the four fictional nations. Select a partner to open diplomacy.</p>
      <div className="nation-grid">
        {game.nations.map((nation, index) => {
          const own = nation.name === player.name;
          return (
            <button key={nation.name} className={`nation-tile tile-${index + 1} ${own ? "own-nation" : ""}`} onClick={() => !own && onSelect(nation)}>
              <span className="mini-label">{own ? "YOUR GOVERNMENT" : nation.faction.toUpperCase()}</span>
              <strong>{nation.name}</strong><span>Capital · {nation.capital}</span>
              <div className="tile-stats"><span>Economy <b>{nation.economy}</b></span><span>Stability <b>{nation.stability}</b></span></div>
              {!own && <span className="tile-relation">Relations {player.relations[nation.name]}/100 <i>↗</i></span>}
            </button>
          );
        })}
      </div>
    </section>
  );
}

function Economy({ player, act, disabled }: { player: GameNation; act: (action: GameAction) => void; disabled: boolean }) {
  return (
    <section className="game-panel full-panel">
      <div className="panel-heading"><div><span className="mini-label">NATIONAL BUDGET / PUBLIC INVESTMENT</span><h2>Economy & development</h2></div><span className="treasury-badge">{player.treasury} CR AVAILABLE</span></div>
      <p className="section-lead">Revenue and upkeep are processed each turn. Invest carefully to build sustainable growth.</p>
      <div className="investment-columns">
        <Meter label="Economic performance" value={player.economy} />
        <Meter label="Infrastructure" value={player.infrastructure} />
        <Meter label="Public confidence" value={player.publicSupport} />
      </div>
      <div className="game-actions">
        <ActionCard title="Modernize infrastructure" detail="Strengthen transport and civic links; improve economic activity and public support." cost="22 credits" onClick={() => act("infrastructure")} disabled={disabled} />
        <ActionCard title="Expand public services" detail="Support social stability and government approval through better services." cost="16 credits" onClick={() => act("public-services")} disabled={disabled} />
        <ActionCard title="Fund research grants" detail="Support civilian innovation in education, health, communications, and energy." cost="20 credits" onClick={() => act("research")} disabled={disabled} />
      </div>
    </section>
  );
}

function Diplomacy({
  targets,
  selected,
  player,
  onSelect,
  act,
  disabled,
}: {
  targets: GameNation[];
  selected?: GameNation;
  player: GameNation;
  onSelect: (event: React.ChangeEvent<HTMLSelectElement>) => void;
  act: (action: GameAction, target?: string) => void;
  disabled: boolean;
}) {
  const targetName = selected?.name ?? "";
  return (
    <section className="game-panel full-panel">
      <div className="panel-heading"><div><span className="mini-label">FOREIGN RELATIONS</span><h2>Diplomacy center</h2></div><span className="outline-tag">PEACEFUL ACTIONS</span></div>
      <p className="section-lead">Dialogue and cooperation can ease tensions and create shared economic opportunities.</p>
      <label className="select-label" htmlFor="diplomacy-target">COUNTERPART</label>
      <select id="diplomacy-target" className="game-select" value={targetName} onChange={onSelect}>
        {targets.map((nation) => <option value={nation.name} key={nation.name}>{nation.name} — {nation.faction}</option>)}
      </select>
      {selected && <div className="relation-card"><span className="relation-orb">◎</span><div><span className="mini-label">BILATERAL RELATIONSHIP</span><strong>{selected.name}</strong><small>{selected.faction} · Capital {selected.capital}</small></div><b className="relation-score">{player.relations[selected.name]}<small>/100</small></b></div>}
      <div className="game-actions">
        <ActionCard title="Open diplomatic dialogue" detail="Hold a bilateral conference and improve relations by 10 points." cost="12 credits" onClick={() => act("dialogue", targetName)} disabled={disabled} />
        <ActionCard title="Propose a cooperation treaty" detail="Sign a fictional economic cooperation agreement; relations +18 and economy +2." cost="24 credits" onClick={() => act("treaty", targetName)} disabled={disabled} />
      </div>
    </section>
  );
}

function Research({ player, act, disabled }: { player: GameNation; act: (action: GameAction) => void; disabled: boolean }) {
  return (
    <section className="game-panel full-panel">
      <div className="panel-heading"><div><span className="mini-label">LONG-TERM CAPABILITIES</span><h2>Research & development</h2></div><span className="outline-tag">CIVILIAN RESEARCH</span></div>
      <p className="section-lead">Invest in civilian science that improves quality of life and long-term resilience.</p>
      <div className="research-score"><strong>{player.research}<small>/100</small></strong><div><span className="mini-label">NATIONAL RESEARCH</span><p>Current research progress</p></div></div>
      <div className="research-grid">
        {["Education & skills", "Medical research", "Clean energy", "Communications", "Transport systems", "Food resilience"].map((item, index) => <div key={item}><span>0{index + 1}</span>{item}<i>IN DEVELOPMENT</i></div>)}
      </div>
      <ActionCard title="Fund research grants" detail="Allocate funding to universities and public research programs. Research +8." cost="20 credits" onClick={() => act("research")} disabled={disabled} />
    </section>
  );
}

function Decisions({ act, disabled }: { act: (action: GameAction) => void; disabled: boolean }) {
  return (
    <section className="game-panel full-panel">
      <div className="panel-heading"><div><span className="mini-label">NATIONAL POLICY</span><h2>Decisions</h2></div><span className="outline-tag">THREE POLICIES AVAILABLE</span></div>
      <p className="section-lead">Each policy spends treasury funds. Effects are applied immediately to your national indicators.</p>
      <div className="game-actions">
        <ActionCard title="Open Dialogue" detail="Improve stability, public support, and relations with all fictional nations." cost="14 credits" onClick={() => act("open-dialogue")} disabled={disabled} />
        <ActionCard title="Green Infrastructure" detail="Support sustainable development; infrastructure +3 and economy +4." cost="20 credits" onClick={() => act("green-infrastructure")} disabled={disabled} />
        <ActionCard title="Economic Resilience" detail="Strengthen the economy and improve stability against future shocks." cost="18 credits" onClick={() => act("economic-resilience")} disabled={disabled} />
      </div>
    </section>
  );
}
