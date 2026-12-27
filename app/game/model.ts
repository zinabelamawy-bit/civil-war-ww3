export type GameNation = {
  name: string;
  faction: string;
  capital: string;
  profile: string;
  economy: number;
  treasury: number;
  stability: number;
  publicSupport: number;
  infrastructure: number;
  research: number;
  population: number;
  relations: Record<string, number>;
};

export type GameState = {
  turn: number;
  playerNation: string;
  nations: GameNation[];
  events: string[];
  complete: boolean;
  ending: string;
};

export type GameAction =
  | "infrastructure"
  | "public-services"
  | "research"
  | "dialogue"
  | "treaty"
  | "open-dialogue"
  | "green-infrastructure"
  | "economic-resilience";

const nationSeeds = [
  {
    name: "Aster Republic",
    faction: "Northern Alliance",
    capital: "Northport",
    profile: "An industrial economy with a long tradition of public services and regional trade.",
    economy: 68,
    treasury: 90,
    stability: 67,
    publicSupport: 61,
    infrastructure: 72,
    research: 24,
    population: 42,
  },
  {
    name: "Solara Federation",
    faction: "Southern Federation",
    capital: "Sol City",
    profile: "A fast-growing federation investing in transport links, education, and regional development.",
    economy: 61,
    treasury: 105,
    stability: 63,
    publicSupport: 66,
    infrastructure: 57,
    research: 19,
    population: 58,
  },
  {
    name: "Vesper Union",
    faction: "Eastern Coalition",
    capital: "New Vesper",
    profile: "A technology-minded union balancing rapid innovation with domestic consensus.",
    economy: 72,
    treasury: 76,
    stability: 58,
    publicSupport: 55,
    infrastructure: 64,
    research: 35,
    population: 51,
  },
  {
    name: "Calder Commonwealth",
    faction: "Western Union",
    capital: "Calder Bay",
    profile: "A diplomatic trading nation known for convening talks and financing shared infrastructure.",
    economy: 65,
    treasury: 112,
    stability: 71,
    publicSupport: 69,
    infrastructure: 68,
    research: 28,
    population: 36,
  },
];

const clamp = (value: number) => Math.max(0, Math.min(100, value));

export function createGame(playerNation: string): GameState {
  if (!nationSeeds.some((nation) => nation.name === playerNation)) {
    throw new Error("Choose one of the fictional nations.");
  }
  const nations = nationSeeds.map((nation) => ({
    ...nation,
    relations: Object.fromEntries(
      nationSeeds
        .filter((other) => other.name !== nation.name)
        .map((other) => [other.name, 50]),
    ),
  }));
  return {
    turn: 1,
    playerNation,
    nations,
    events: [
      "Turn 1 — Your government receives a briefing on a fictional international crisis. Negotiations remain possible.",
    ],
    complete: false,
    ending: "",
  };
}

export function isGameState(value: unknown): value is GameState {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<GameState>;
  return (
    Number.isInteger(candidate.turn) &&
    (candidate.turn ?? 0) >= 1 &&
    typeof candidate.playerNation === "string" &&
    Array.isArray(candidate.nations) &&
    candidate.nations.some((nation) => nation?.name === candidate.playerNation) &&
    candidate.nations.every(
      (nation) =>
        nation &&
        typeof nation.name === "string" &&
        typeof nation.faction === "string" &&
        typeof nation.capital === "string" &&
        typeof nation.profile === "string" &&
        [nation.economy, nation.treasury, nation.stability, nation.publicSupport,
          nation.infrastructure, nation.research, nation.population].every(Number.isFinite) &&
        nation.relations &&
        typeof nation.relations === "object" &&
        Object.values(nation.relations).every(Number.isFinite),
    ) &&
    Array.isArray(candidate.events) &&
    candidate.events.every((event) => typeof event === "string") &&
    typeof candidate.complete === "boolean" &&
    typeof candidate.ending === "string"
  );
}

export function runAction(
  current: GameState,
  action: GameAction,
  targetName?: string,
): { state: GameState; message: string } {
  if (current.complete) return { state: current, message: "This campaign has ended." };

  const state: GameState = {
    ...current,
    nations: current.nations.map((nation) => ({
      ...nation,
      relations: { ...nation.relations },
    })),
    events: [...current.events],
  };
  const player = state.nations.find((nation) => nation.name === state.playerNation);
  if (!player) throw new Error("The saved campaign is missing its player nation.");

  const spend = (cost: number) => {
    if (player.treasury < cost) return false;
    player.treasury -= cost;
    return true;
  };
  const relationAction = (improvement: number) => {
    const target = state.nations.find((nation) => nation.name === targetName);
    if (!target || target === player) return "Choose another fictional nation first.";
    const changed = clamp((player.relations[target.name] ?? 50) + improvement);
    player.relations[target.name] = changed;
    target.relations[player.name] = clamp((target.relations[player.name] ?? 50) + improvement);
    return "";
  };
  const noFunds = "The treasury cannot cover that program. Advance a turn or choose a lower-cost action.";
  let message: string;

  switch (action) {
    case "infrastructure":
      if (!spend(22)) return { state: current, message: noFunds };
      player.infrastructure = clamp(player.infrastructure + 5);
      player.economy = clamp(player.economy + 2);
      player.publicSupport = clamp(player.publicSupport + 1);
      message = "Infrastructure program funded: infrastructure +5, economy +2, public support +1.";
      break;
    case "public-services":
      if (!spend(16)) return { state: current, message: noFunds };
      player.stability = clamp(player.stability + 5);
      player.publicSupport = clamp(player.publicSupport + 4);
      message = "Public services expanded: stability +5, public support +4.";
      break;
    case "research":
      if (!spend(20)) return { state: current, message: noFunds };
      player.research = clamp(player.research + 8);
      player.economy = clamp(player.economy + 1);
      message = "Research grants awarded: research +8, economy +1.";
      break;
    case "dialogue":
    case "treaty": {
      const cost = action === "dialogue" ? 12 : 24;
      if (!spend(cost)) return { state: current, message: noFunds };
      const error = relationAction(action === "dialogue" ? 10 : 18);
      if (error) return { state: current, message: error };
      if (action === "dialogue") {
        player.stability = clamp(player.stability + 1);
        message = `Dialogue with ${targetName} improved relations by 10.`;
      } else {
        player.economy = clamp(player.economy + 2);
        message = `A cooperation treaty with ${targetName} was signed: relations +18, economy +2.`;
      }
      break;
    }
    case "open-dialogue":
      if (!spend(14)) return { state: current, message: noFunds };
      player.stability = clamp(player.stability + 5);
      player.publicSupport = clamp(player.publicSupport + 2);
      for (const nation of state.nations) {
        if (nation !== player) {
          player.relations[nation.name] = clamp(player.relations[nation.name] + 2);
          nation.relations[player.name] = clamp(nation.relations[player.name] + 2);
        }
      }
      message = "An open-dialogue initiative improved stability and relations.";
      break;
    case "green-infrastructure":
      if (!spend(20)) return { state: current, message: noFunds };
      player.infrastructure = clamp(player.infrastructure + 3);
      player.economy = clamp(player.economy + 4);
      message = "A sustainable infrastructure program improved development.";
      break;
    case "economic-resilience":
      if (!spend(18)) return { state: current, message: noFunds };
      player.economy = clamp(player.economy + 5);
      player.stability = clamp(player.stability + 2);
      message = "A resilience package strengthened the economy and stability.";
      break;
  }

  return { state, message };
}

export function advanceTurn(current: GameState): { state: GameState; message: string } {
  if (current.complete) return { state: current, message: "This campaign has ended." };
  const state: GameState = {
    ...current,
    turn: current.turn + 1,
    nations: current.nations.map((nation) => ({
      ...nation,
      relations: { ...nation.relations },
    })),
    events: [...current.events],
  };
  const player = state.nations.find((nation) => nation.name === state.playerNation);
  if (!player) throw new Error("The saved campaign is missing its player nation.");

  for (const nation of state.nations) {
    const income = Math.max(3, Math.floor(nation.economy / 12) + Math.floor(nation.infrastructure / 20));
    nation.treasury += income;
    nation.economy = clamp(nation.economy + Math.max(1, Math.floor(nation.infrastructure / 30)));
    nation.stability = clamp(nation.stability + (nation.treasury >= 8 ? 1 : -2));
    nation.treasury = Math.max(0, nation.treasury - 5);
  }

  const events = [
    () => {
      player.economy = clamp(player.economy + 2);
      for (const nation of state.nations) {
        if (nation !== player) {
          player.relations[nation.name] = clamp(player.relations[nation.name] + 1);
          nation.relations[player.name] = clamp(nation.relations[player.name] + 1);
        }
      }
      return "A regional trade forum opens new channels for cooperation. Economy +2; relations +1.";
    },
    () => {
      player.stability = clamp(player.stability + 2);
      player.publicSupport = clamp(player.publicSupport + 2);
      return "A civic partnership expands access to public services. Stability +2; support +2.";
    },
    () => {
      player.treasury = Math.max(0, player.treasury - 6);
      player.economy = clamp(player.economy - 1);
      return "A temporary supply disruption strains public finances. Treasury -6; economy -1.";
    },
    () => {
      player.research = clamp(player.research + 3);
      return "A university consortium shares a scientific breakthrough. Research +3.";
    },
  ];
  const event = events[(state.turn - 2) % events.length]();
  state.events.unshift(`Turn ${state.turn} — ${event}`);
  state.events = state.events.slice(0, 30);

  if (player.stability <= 5) {
    state.complete = true;
    state.ending = "Institutional crisis: public confidence fell too low to sustain the government.";
  } else if (state.turn >= 20) {
    const relations = Object.values(player.relations);
    const averageRelations = relations.reduce((sum, value) => sum + value, 0) / relations.length;
    if (averageRelations >= 75) {
      state.ending = "Diplomatic victory: sustained dialogue produced a durable regional settlement.";
    } else if (player.stability >= 78) {
      state.ending = "Stability victory: institutions and public services remained resilient.";
    } else if (player.economy >= 85 && player.infrastructure >= 75) {
      state.ending = "Development victory: long-term investment created a resilient, connected economy.";
    } else {
      state.ending = "Negotiated conclusion: the crisis eased, but the world remains politically divided.";
    }
    state.complete = true;
  }
  if (state.complete) state.events.unshift(`Campaign conclusion — ${state.ending}`);
  return { state, message: `Turn ${state.turn} began. Income, expenses, and political indicators were updated.` };
}
