import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity } from "./_ItemActivities";

/**
 * Sunbaked Cassettes (Obojima: Tales from the Tall Grass): as a Bonus Action you roll a d4. On 1 to 3
 * you regain an expended spell slot of that level (or of the next-highest level you have expended), on
 * a 4 you teleport 30 feet in a random direction. Once you regain a slot this way you can't again
 * until the next dawn. Draw Power rolls the d4 and spends nothing; Regain Spell Slot restores the slot,
 * its level picked by scaling as Liquid Arcana's (up to 9th, as the next-highest expended level
 * can be above 3rd), and spends the dawn use (the parse spent the use on every roll). Regain Pact Slot
 * restores a Pact Magic slot instead, as Liquid Arcana's pact drink does. Either spends the dawn use
 * only when it restores a slot.
 */
export default class SunbakedCassettes extends DDBEnricherData {

  static REGAIN = "Regain Spell Slot";

  static REGAIN_PACT = "Regain Pact Slot";

  /**
   * 1 when the slot level picked by scaling (`@scaling.increase` 0 is 1st level) has an expended slot,
   * else 0: dnd5e takes a negative spell slot cost on a full level, over its maximum, so both the
   * refund and the dawn use read this and a full level spends and restores nothing.
   */
  static REFUND = Array.from({ length: 9 }, (_, index) =>
    `max(0, 1 - abs(@scaling.increase - ${index})) * min(1, max(0, @spells.spell${index + 1}.max - @spells.spell${index + 1}.value))`,
  ).join(" + ");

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
        itemConsumeValue: `(${SunbakedCassettes.REFUND})`,
        additionalConsumptionTargets: [
          {
            type: "spellSlots",
            target: "1",
            value: `-(${SunbakedCassettes.REFUND})`,
            scaling: { mode: "level", formula: "" },
          },
        ],
        data: {
          consumption: {
            scaling: { allowed: true, max: "9" },
          },
          duration: { value: "", units: "inst", special: "", override: true },
        } as Partial<I5eActivity>,
      }),
      itemActivity(SunbakedCassettes.REGAIN_PACT, DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationType: "special",
        activationCondition: "After rolling 1 to 3: only if your Pact Magic slot level is no higher than the roll, or is the next-highest level you have expended",
        noConsumeTargets: false,
        addItemConsume: true,
        itemConsumeValue: "min(1,max(0,@spells.pact.max - @spells.pact.value))",
        additionalConsumptionTargets: [
          {
            type: "attribute",
            target: "spells.pact.value",
            // refunds nothing at a full pool
            value: "-min(1,max(0,@spells.pact.max - @spells.pact.value))",
          },
        ],
        data: {
          duration: { value: "", units: "inst", special: "", override: true },
        } as Partial<I5eActivity>,
      }),
    ];
  }

}
