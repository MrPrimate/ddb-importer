import DDBEnricherData from "../data/DDBEnricherData";
import { dropOwnUseCastFallbacks, finishOwnUseCasts, itemUses, ownUseCastFallbacks } from "./_ItemActivities";

/**
 * Sanctum Amulet (Bigby Presents: Glory of the Giants): resistance to necrotic damage (DDB's) and
 * spare the dying at will as an action or a bonus action (the cast is a bonus action, its condition
 * says either; the cast is DDB's item spell or the one read from the description, with a "Cast"
 * utility standing in when the spell is not in the compendium). Invoking the rune, a reaction once
 * per dawn: a creature you can see within 60 feet reduced to 0 hit points by damage drops to 1 hit
 * point instead.
 * The once-per-dawn invocation spends the item's use, kept spent across a re-import.
 */
export default class SanctumAmulet extends DDBEnricherData {

  static CASTS = [{
    spell: "Spare the Dying",
    atWill: true,
    activation: { type: "bonus" as const, value: 1, condition: "An action or a bonus action" },
  }];

  override get activity(): IDDBActivityData {
    return {
      name: "Invoke the Rune",
      activationType: "reaction",
      activationCondition: "A creature you can see within 60 feet is reduced to 0 hit points by damage: it drops to 1 hit point instead",
      noConsumeTargets: true,
      addItemConsume: true,
      targetType: "creature",
      targetCount: "1",
      data: {
        range: { value: "60", units: "ft", special: "", override: true },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return ownUseCastFallbacks(SanctumAmulet.CASTS);
  }

  override async cleanup(): Promise<void> {
    finishOwnUseCasts(this, SanctumAmulet.CASTS);
    dropOwnUseCastFallbacks(this, SanctumAmulet.CASTS);
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "dawn", type: "recoverAll", formula: "" }]);
  }

}
