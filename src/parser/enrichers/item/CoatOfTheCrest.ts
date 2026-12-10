import { utils } from "../../../lib/_module";
import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Coat of the Crest (Tal'Dorei Campaign Setting Reborn): +1 AC (DDB's). 3 charges, 1d3 at dawn (DDB's,
 * kept spent across a re-import). As a reaction when you are targeted by an attack, 1 charge gives
 * resistance to one damage type of that attack until the start of your next turn: one effect per type
 * to choose from.
 */
export default class CoatOfTheCrest extends DDBEnricherData {

  static ACTIVITY = "Crest's Ward";

  override get activity(): IDDBActivityData {
    return {
      name: CoatOfTheCrest.ACTIVITY,
      activationType: "reaction",
      activationCondition: "You are the target of an attack: resistance to one type of its damage",
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: specialDuration("Until the start of your next turn"),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return DDBEnricherData.allDamageTypes().map((type) => ({
      name: `Coat of the Crest: ${utils.capitalize(type)} Resistance`,
      activityMatch: CoatOfTheCrest.ACTIVITY,
      changes: [DDBEnricherData.ChangeHelper.damageResistanceChange(type)],
      options: { transfer: false, expiry: "sourceStart" as const, description: `Resistance to ${type} damage from the triggering attack, until the start of your next turn.` },
    }));
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "3", [{ period: "dawn", type: "formula", formula: "1d3" }]);
  }

}
