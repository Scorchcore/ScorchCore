import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";

type Kind = "aqua" | "planta" | "bestia";
interface State {
  ore: number;
  energy: number;
  items: { kind: Kind; variant: number }[];
  network: { x: boolean; discord: boolean };
  everConnected: boolean;
  vote: string | null;
  reaction: string | null;
}
interface ForgeDemo {
  fresh: () => State;
  load: (getValue: () => string) => State;
  transmute: (state: State, kind: Kind) =>
    | { state: State; gain: number; name: string }
    | { error: string };
  resupply: (state: State) => State;
  score: (state: State) => { forge: number; social: number; levels: number };
  socialize: (state: State, type: string, value: string) => State;
}
const source = readFileSync(
  new URL("../../../public/season-0/forge.js", import.meta.url),
  "utf8",
);
const demo: ForgeDemo = runInNewContext(source + "\nForgeS1;");

describe("Season 0 Forge demo", () => {
  it("spends demo resources and unlocks all four chapters", () => {
    let state = demo.fresh();
    for (const kind of ["aqua", "planta", "bestia", "aqua", "planta"] as const) {
      const result = demo.transmute(state, kind);
      if ("error" in result) throw new Error(result.error);
      state = result.state;
    }
    expect(state.ore).toBe(0);
    expect(state.energy).toBe(3);
    expect(state.items).toHaveLength(5);
    expect(demo.score(state)).toMatchObject({ forge: 600, levels: 4 });
    expect(demo.transmute(state, "aqua")).toHaveProperty("error");
    expect(demo.resupply(state).ore).toBe(10);
  });

  it("caps simulated missions and restores local progress", () => {
    let state = demo.fresh();
    state = demo.socialize(state, "connect", "x");
    state = demo.socialize(state, "connect", "x");
    state = demo.socialize(state, "connect", "discord");
    state = demo.socialize(state, "vote", "Aqua");
    state = demo.socialize(state, "vote", "Planta");
    state = demo.socialize(state, "react", "Fuego");
    state = demo.load(() => JSON.stringify(state));
    expect(demo.score(state)).toMatchObject({ forge: 0, social: 60 });
    expect(state.vote).toBe("Planta");
    expect(state.network).toEqual({ x: false, discord: true });
    expect(demo.load(() => "{invalid").items).toHaveLength(0);
  });
});
