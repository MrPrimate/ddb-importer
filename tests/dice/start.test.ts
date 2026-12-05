// startDdbDice (vendor/dice-ddb-nice/index.mjs): only one copy of the library may run, and it
// changes Dice So Nice only when it has D&D Beyond sets to register.
import { startDdbDice, setsToRegister } from "../../vendor/dice-ddb-nice/index.mjs";

const RUNNING = Symbol.for("dice-ddb-nice.running");
const globals = globalThis as Record<symbol, unknown>;

describe("startDdbDice", () => {
  afterEach(() => {
    delete globals[RUNNING];
  });

  it("hands back the running copy's api and starts nothing when another module runs the library", () => {
    const running = { host: "dice-ddb-nice" };
    globals[RUNNING] = { host: "dice-ddb-nice", api: running };
    const register = vi.spyOn(game.settings, "register");
    const log = vi.spyOn(console, "info").mockImplementation(() => {});
    expect(startDdbDice({ moduleId: "ddb-importer" })).toBe(running);
    expect(register).not.toHaveBeenCalled();
    register.mockRestore();
    log.mockRestore();
  });
});

describe("setsToRegister", () => {
  const sets = ["00101", "00102"].map((id) => ({ set: { id } }));

  it("registers every set when the picker has no explicit list", () => {
    expect(setsToRegister(sets, null)).toEqual(sets);
  });

  it("registers only the picker's sets, and none when every set is turned off", () => {
    expect(setsToRegister(sets, ["00102"]).map((s: { set: { id: string } }) => s.set.id)).toEqual(["00102"]);
    expect(setsToRegister(sets, [])).toEqual([]);
  });

  it("registers nothing when there are no sets", () => {
    expect(setsToRegister([], null)).toEqual([]);
  });
});
