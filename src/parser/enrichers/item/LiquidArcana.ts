import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity } from "./_ItemActivities";

/**
 * Liquid Arcana (Obojima: Tales from the Tall Grass): the brewer rolls a d4 for the highest spell
 * slot level it can restore; drinking it restores one expended spell slot of that level or lower.
 * Drink restores a slot, its level picked when used (1st to 4th, as the brewer's roll allows), the
 * same scaled refund as the artificer's Magic Item Tinker (the parse had a bare utility). dnd5e's
 * slot refund has no ceiling, so the card asks for an expended slot. Drink (Pact Magic) restores a
 * Pact Magic slot instead, capped at the pact maximum as the Rod of the Pact Keeper does.
 */
export default class LiquidArcana extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity("Drink (Pact Magic)", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationType: "bonus",
        activationCondition: "Only if your Pact Magic slot level is no higher than the brewer's d4 roll (a slot above 4th level, or a full pool, restores nothing)",
        noConsumeTargets: false,
        addItemConsume: true,
        itemConsumeValue: "1",
        additionalConsumptionTargets: [
          {
            type: "attribute",
            target: "spells.pact.value",
            // refunds nothing at a full pool or past the potion's 4th-level ceiling
            value: "-min(1,max(0,@spells.pact.max - @spells.pact.value)) * min(1,max(0,5 - @spells.pact.level))",
          },
        ],
        data: {
          duration: { value: "", units: "inst", special: "", override: true },
        } as Partial<I5eActivity>,
      }),
    ];
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Drink",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      activationCondition: "Pick the level of an expended spell slot, no higher than the brewer's d4 roll",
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
          scaling: { allowed: true, max: "4" },
        },
        duration: { value: "", units: "inst", special: "", override: true },
      } as Partial<I5eActivity>,
    };
  }

}
