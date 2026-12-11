import DDBEnricherData from "../data/DDBEnricherData";
import { targetPatch } from "../data/ActivityShapes";

/**
 * A failed Wisdom save frightens the target until the start of the caster's next turn, with
 * Vulnerability to the caster's choice of Bludgeoning, Piercing or Slashing: one effect per choice.
 * One more target per slot level above 2nd. Midi offers the three as a choice (chooseEffects).
 */
export default class UnravelingWhisper extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        midiProperties: { chooseEffects: true },
        target: targetPatch({
          type: "creature",
          count: "@item.level - 1",
          choice: false,
          special: "Creatures you can see",
          override: true,
        }),
      },
    };
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [["bludgeoning", "Bludgeoning"], ["piercing", "Piercing"], ["slashing", "Slashing"]].map(([type, label]) => ({
      name: `Unraveling Whisper: Vulnerable to ${label}`,
      statuses: ["Frightened"],
      options: {
        durationSeconds: null,
        expiry: "sourceStart",
        description: `Frightened until the start of the caster's next turn, with Vulnerability to ${type} damage while Frightened this way.`,
      },
      changes: [
        DDBEnricherData.ChangeHelper.damageVulnerabilityChange(type),
      ],
    }));
  }

}
