import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity } from "./_ItemActivities";

/**
 * Sunbaked Cassettes (Obojima: Tales from the Tall Grass): as a Bonus Action you roll a d4. On 1 to 3
 * you regain an expended spell slot of that level (or of the next-highest level you have expended), on
 * a 4 you teleport 30 feet in a random direction. Once you regain a slot this way you can't again
 * until the next dawn. Draw Power rolls the d4 and spends nothing; Regain Spell Slot restores the slot,
 * its level picked by scaling from 1st to 3rd as Liquid Arcana's, and spends the dawn use (the parse
 * spent the use on every roll).
 */
export default class SunbakedCassettes extends DDBEnricherData {

  static REGAIN = "Regain Spell Slot";

  override get activity(): IDDBActivityData {
    return {
      name: "Draw Power",
      activationCondition: "On a 1 to 3 use Regain Spell Slot at that level; on a 4 you teleport 30 feet in a random direction",
      noConsumeTargets: true,
      data: {
        roll: { formula: "1d4", name: "Draw Power", prompt: false, visible: true },
        duration: { value: "", units: "inst", special: "", override: true },
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity(SunbakedCassettes.REGAIN, DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationType: "special",
        activationCondition: "After rolling 1 to 3: pick the rolled level, or the next-highest level you have expended if you have no expended slot of it",
        noConsumeTargets: false,
        addItemConsume: true,
        itemConsumeValue: "1",
        additionalConsumptionTargets: [
          {
            type: "spellSlots",
            target: "1",
            value: "-1",
            scaling: { mode: "level", formula: "" },
          },
        ],
        data: {
          consumption: {
            scaling: { allowed: true, max: "3" },
          },
          duration: { value: "", units: "inst", special: "", override: true },
        } as Partial<I5eActivity>,
      }),
    ];
  }

}
