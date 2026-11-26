import DDBEnricherData from "../data/DDBEnricherData";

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
        target: {
          override: true,
          affects: { count: "@item.level - 1", type: "creature", choice: false, special: "Creatures you can see" },
          template: {},
        },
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
