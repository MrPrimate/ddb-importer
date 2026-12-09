import MidiEffects from "../../../../src/parser/enrichers/effects/MidiEffects";
import { withSystemVersion } from "../../../_fixtures/systemVersion";

// midi-qol for dnd5e 6.1 finds a creature's lost Reactions by dnd5e's No Reactions effect (its icon
// survives on an applied copy), not by the old flags.midi-qol.noReaction change.

const NO_REACTION = { key: "flags.midi-qol.noReaction", type: "custom", value: "1", priority: 20 };
const SLOW = { key: "system.attributes.ac.bonus", type: "add", value: "-2", priority: 20 };
const USE_FAIL = { key: "flags.automated-conditions-5e.use.fail", type: "override", value: "activity.activation.type === 'reaction'; description=No Reactions", priority: 20 };

const effect = (name: string, changes: any[], extra: Record<string, unknown> = {}): any => ({
  _id: `${name.replace(/\W/g, "")}0000000000000000`.slice(0, 16),
  name,
  img: "icons/test.webp",
  statuses: [],
  description: "Test effect.",
  duration: { value: 6, units: "seconds", expiry: "turnStart" },
  system: { changes },
  flags: { ddbimporter: { activityMatch: "Test Save" }, dae: { specialDuration: ["isDamaged"] } },
  ...extra,
});

describe("MidiEffects.addNoReactionsMarkers", () => {
  it("adds a No Reactions effect beside one that does more, with its links and duration", () => {
    withSystemVersion("6.1.2", () => {
      const slowed = effect("Test Slowed", [SLOW, NO_REACTION, USE_FAIL]);
      const result = MidiEffects.addNoReactionsMarkers([slowed]);
      expect(result).toHaveLength(2);
      expect(result[0]).toBe(slowed);
      expect(slowed.system.changes).toEqual([SLOW, USE_FAIL]);
      expect(slowed.img).toBe("icons/test.webp");
      const marker = result[1];
      expect(marker).toMatchObject({
        name: "No Reactions",
        img: "systems/dnd5e/icons/svg/statuses/no-reactions.svg",
        statuses: [],
        system: { changes: [] },
        duration: { value: 6, units: "seconds", expiry: "turnStart" },
        flags: { ddbimporter: { activityMatch: "Test Save" }, dae: { specialDuration: ["isDamaged"] } },
        _stats: { compendiumSource: "Compendium.dnd5e.effects.ActiveEffect.tZuPpkTWg8lVjxhL" },
      });
      expect(marker._id).not.toBe(slowed._id);
    });
  });

  it("adds one beside an effect whose only other part is a status", () => {
    withSystemVersion("6.1.2", () => {
      const prone = effect("Test Knockdown", [NO_REACTION], { statuses: ["prone"] });
      const result = MidiEffects.addNoReactionsMarkers([prone]);
      expect(result.map((e) => e.name)).toEqual(["Test Knockdown", "No Reactions"]);
      expect(prone.system.changes).toEqual([]);
    });
  });

  it("turns an effect that only took Reactions away into the No Reactions effect", () => {
    withSystemVersion("6.1.2", () => {
      const only = effect("Test Bolt: No Reactions", [NO_REACTION]);
      const result = MidiEffects.addNoReactionsMarkers([only]);
      expect(result).toEqual([only]);
      expect(only).toMatchObject({
        name: "Test Bolt: No Reactions",
        img: "systems/dnd5e/icons/svg/statuses/no-reactions.svg",
        system: { changes: [] },
        _stats: { compendiumSource: "Compendium.dnd5e.effects.ActiveEffect.tZuPpkTWg8lVjxhL" },
      });
    });
  });

  it("marks one in place when AC5e's no-reactions change is its only other part", () => {
    withSystemVersion("6.1.2", () => {
      const goaded = effect("Test Goad: No Reactions", [NO_REACTION, USE_FAIL]);
      expect(MidiEffects.addNoReactionsMarkers([goaded])).toEqual([goaded]);
      expect(goaded).toMatchObject({ img: "systems/dnd5e/icons/svg/statuses/no-reactions.svg", system: { changes: [USE_FAIL] } });
    });
  });

  it("leaves effects without the flag alone", () => {
    withSystemVersion("6.1.2", () => {
      const slowed = effect("Test Slowed", [SLOW]);
      expect(MidiEffects.addNoReactionsMarkers([slowed])).toEqual([slowed]);
      expect(slowed.img).toBe("icons/test.webp");
    });
  });

  it("keeps the old flag on dnd5e 6.0, which ships no No Reactions effect", () => {
    withSystemVersion("6.0.6", () => {
      const slowed = effect("Test Slowed", [SLOW, NO_REACTION]);
      expect(MidiEffects.addNoReactionsMarkers([slowed])).toEqual([slowed]);
      expect(slowed.system.changes).toEqual([SLOW, NO_REACTION]);
    });
  });
});
