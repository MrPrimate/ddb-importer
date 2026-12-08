import { dropUnavailableMagicEffects } from "../../src/hooks/init/magicEffectGate";

/** An attack on an item whose effects `hexed` (flagged) and `shine` (not) are linked to it. */
function attack(magicAvailable: boolean | undefined) {
  const effects = new Map<string, Record<string, any>>([
    ["hexed", { flags: { ddbimporter: { requireMagic: true } } }],
    ["shine", { flags: {} }],
  ]);
  return {
    item: { system: { magicAvailable }, effects },
    applicableEffects: [
      { _id: "hexed", relativeUUID: ".ActiveEffect.hexed" },
      { _id: "shine", relativeUUID: ".ActiveEffect.shine" },
    ],
  };
}

const message = () => ({ data: { system: { effects: [".ActiveEffect.hexed", ".ActiveEffect.shine"] } } });

describe("dropUnavailableMagicEffects", () => {
  it("keeps every effect while the item's magic is available", () => {
    const config = message();
    dropUnavailableMagicEffects(attack(true), config);
    expect(config.data.system.effects).toEqual([".ActiveEffect.hexed", ".ActiveEffect.shine"]);
  });

  it("keeps every effect on an item type without magic availability", () => {
    const config = message();
    dropUnavailableMagicEffects(attack(undefined), config);
    expect(config.data.system.effects).toEqual([".ActiveEffect.hexed", ".ActiveEffect.shine"]);
  });

  it("drops only the flagged effects while the item's magic is unavailable", () => {
    const config = message();
    dropUnavailableMagicEffects(attack(false), config);
    expect(config.data.system.effects).toEqual([".ActiveEffect.shine"]);
  });

  it("leaves a message with no offered effects alone", () => {
    const config = { data: {} };
    dropUnavailableMagicEffects(attack(false), config);
    expect(config).toEqual({ data: {} });
  });
});
