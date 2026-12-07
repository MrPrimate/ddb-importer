import DDBEnricherData from "../data/DDBEnricherData";
import { dropCastFallbacks, itemCast, ownUseCastFallbacks, setItemCastDetails } from "./_ItemActivities";

/**
 * Arcane Mirror (The Griffon's Saddlebag: Book One): a Shield with 10 charges, 1d6 + 4 back at dawn
 * (DDB's). A reaction when you're hit by an attack casts shield from it once per short or long rest
 * (its own use, a fallback standing in for a spell missing from the compendium). When you succeed on
 * a save against a spell targeting only you, or a spell attack misses you, a reaction and charges
 * equal to the spell's level (up to 6) reflect it: the caster makes a DC 16 Dexterity save, taking
 * 1d8 radiant damage per charge, half on a success (Reflect Spell, consumption scaling).
 */
export default class ArcaneMirror extends DDBEnricherData {

  static SHIELD_ACTIVATION: Omit<I5eActivityActivation, "override"> = { type: "reaction", value: 1, condition: "When you're hit by an attack while holding the Shield" };

  override get activity(): IDDBActivityData {
    return {
      name: "Reflect Spell",
      activationType: "reaction",
      activationCondition: "You succeed on a saving throw against a spell that targets only you, or a spell attack roll misses you: learn the spell's level and spend that many charges (level 6 at most). A spell that would deal you half damage on a success deals you none",
      overrideActivation: true,
      // it never follows a hit, which is when midi offers an unconditioned reaction
      midiManualReaction: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      addScalingMode: "amount",
      addScalingFormula: "1",
      addConsumptionScalingMax: "6",
      data: {
        range: { override: true, value: null, units: "spec", special: "The spell's caster" },
        target: { override: true, affects: { type: "creature", count: "1", choice: false, special: "" }, template: { type: "", size: "", units: "ft", count: "", contiguous: false } },
        damage: {
          onSave: "half",
          parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, type: "radiant", scalingMode: "whole", scalingNumber: 1 })],
        },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemCast("Shield", { perPeriod: "sr" }),
      ...ownUseCastFallbacks([{ spell: "Shield", period: "sr", activation: ArcaneMirror.SHIELD_ACTIVATION }]),
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, { Shield: { activation: ArcaneMirror.SHIELD_ACTIVATION } });
    dropCastFallbacks(this, ["Shield"]);
  }

}
