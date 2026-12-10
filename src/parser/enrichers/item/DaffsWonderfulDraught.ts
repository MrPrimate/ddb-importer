import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast, itemHeal, setItemCastDetails } from "./_ItemActivities";
import { durationPatch, instantDuration } from "../data/ActivityShapes";

/**
 * Daff's Wonderful Draught (Frontiers of Eberron: Quickstone): Drink (a Bonus Action, on you or a
 * creature within 5 feet) rolls the 1d6 table and spends nothing; each result is its own activity,
 * and the one used spends the potion: 1-3 heals 4d4 + 4, 4 Detect Thoughts (save DC 13), 5 Haste,
 * 6 Tasha's Hideous Laughter (DC 13 Wisdom save, for 1 minute with no Concentration), the casts kept
 * out of the spellbook. The drinker concentrates on Detect Thoughts and Haste, but dnd5e starts a
 * cast's Concentration on the item's holder (ending any the holder already has), so for another
 * drinker the holder unticks Concentration in the use dialog and the drinker's is tracked by hand.
 * DDB's parse was a Wisdom save with no effect.
 */
export default class DaffsWonderfulDraught extends DDBEnricherData {

  static CASTS = ["Detect Thoughts", "Haste", "Tasha's Hideous Laughter"];

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Drink",
      activationType: "bonus",
      activationCondition: "You or a creature within 5 feet drinks it, then use the result rolled",
      overrideActivation: true,
      targetType: "creature",
      noConsumeTargets: true,
      data: {
        roll: { prompt: false, visible: true, formula: "1d6", name: "Potion Effects" },
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemHeal("1-3: Regain Hit Points", DDBEnricherData.basicDamagePart({ number: 4, denomination: 4, bonus: "4", types: ["healing"] }), {
        condition: "The drinker rolled 1-3",
        range: { value: "5", units: "ft" },
        charges: "1",
        data: { duration: instantDuration() } as Partial<I5eActivity>,
      }),
      itemCast("Detect Thoughts", { dc: 13, charges: 1 }),
      itemCast("Haste", { charges: 1 }),
      itemCast("Tasha's Hideous Laughter", { dc: 13, charges: 1 }),
    ];
  }

  override async cleanup(): Promise<void> {
    const details = (condition: string) => ({
      activation: { type: "special" as const, value: null, condition },
      spellbook: false,
    });
    setItemCastDetails(this.data as { system?: { activities?: Record<string, I5eActivity> } }, {
      "Detect Thoughts": details("The drinker rolled 4: it gains the effects for 1 minute, on its own Concentration. If another creature drank it, untick Concentration when using this and track the drinker's by hand"),
      "Haste": details("The drinker rolled 5: it gains the effects for 1 minute, on its own Concentration. If another creature drank it, untick Concentration when using this and track the drinker's by hand"),
      "Tasha's Hideous Laughter": {
        ...details("The drinker rolled 6: it saves or suffers the effects for 1 minute, with no Concentration"),
        // an overridden duration without concentration strips the spell's Concentration
        duration: durationPatch({ units: "minute", value: "1", special: "", concentration: false }),
        // dnd5e 6.0 keeps it under a duration override, so it is also an ignored property
        ignoreProperties: ["concentration"],
      },
    });
  }

}
