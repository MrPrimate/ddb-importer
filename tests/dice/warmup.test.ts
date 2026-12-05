// Which D&D Beyond dice the shader warm-up builds (vendor/dice-ddb-nice/warmup.mjs): the DDB
// systems in users' Dice So Nice appearance and role appearance flags.
import { chosenDice } from "../../vendor/dice-ddb-nice/warmup.mjs";

const user = (flags: Record<string, unknown>) => ({ getFlag: (_scope: string, key: string) => flags[key] });
const isDdb = (id: string) => id.startsWith("dice-ddb-nice-");

describe("shader warm-up: chosen dice", () => {
  it("takes every die of a DDB system chosen globally, and single dice by type", () => {
    const users = [
      user({ appearance: { global: { system: "dice-ddb-nice-plastic-00305" }, d20: { system: "dice-ddb-nice-rime" } } }),
    ];
    const chosen = chosenDice(users, isDdb);
    expect([...chosen.get("dice-ddb-nice-plastic-00305")!.keys()]).toEqual(["d4", "d6", "d8", "d10", "d12", "d20", "d100"]);
    expect([...chosen.get("dice-ddb-nice-rime")!.keys()]).toEqual(["d20"]);
  });

  it("ignores other systems and odd scopes, and reads role appearances", () => {
    const users = [
      user({ appearance: { global: { system: "standard" }, d20: { system: "dot" }, bogus: { system: "dice-ddb-nice-x" } } }),
      user({ roleAppearance: { attack: { d20: { system: "dice-ddb-nice-vecna", systemSettings: { a: 1 } } } } }),
      user({}),
    ];
    const chosen = chosenDice(users, isDdb);
    expect([...chosen.keys()]).toEqual(["dice-ddb-nice-vecna"]);
    expect(chosen.get("dice-ddb-nice-vecna")!.get("d20")).toMatchObject({ systemSettings: { a: 1 } });
  });

  it("chooses nothing when no user picked a DDB set", () => {
    expect(chosenDice([user({ appearance: { global: { system: "standard" } } })], isDdb).size).toBe(0);
  });
});
