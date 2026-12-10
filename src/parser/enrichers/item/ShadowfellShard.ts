import { DICTIONARY } from "../../../config/_module";
import { utils } from "../../../lib/_module";
import DDBEnricherData from "../data/DDBEnricherData";
import { METAMAGIC_CONDITION } from "./_PlanarShard";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Shadowfell Shard (Tasha's Cauldron of Everything): when you use a Metamagic option you can curse
 * a creature the spell targets; until the end of your next turn it has Disadvantage on ability checks
 * and saving throws with an ability you choose. One effect per ability on the card, as the official
 * copy.
 */
export default class ShadowfellShard extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Curse",
      activationType: "special",
      activationCondition: `${METAMAGIC_CONDITION}: choose one ability score`,
      targetType: "creature",
      noTemplate: true,
      data: {
        range: { value: null, units: "spec", special: "A creature targeted by the spell", override: true },
        target: {
          override: true,
          affects: { type: "creature", count: "1", choice: false, special: "" },
          template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "" },
        },
        duration: activityDuration({ units: "round", value: "1", special: "Until the end of your next turn" }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return DICTIONARY.actor.abilities.map((ability) => ({
      name: `Cursed ${utils.capitalize(ability.long)}`,
      activityMatch: "Curse",
      options: { transfer: false, expiry: "sourceEnd" },
      changes: [
        helper.disadvantageAbilityCheckChange(ability.value),
        helper.disadvantageAbilitySaveChange(ability.value),
      ],
    }));
  }

}
