import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity } from "./_ItemActivities";
import { activityDuration, damagePatch, instantDuration } from "../data/ActivityShapes";

/**
 * Ghost Step Tattoo (Tasha's Cauldron of Everything): 3 charges regained at dawn; as a bonus action
 * a charge makes you incorporeal until the end of your next turn: resistance to nonmagical
 * bludgeoning, piercing and slashing, and you can't be grappled or restrained. As the official copy,
 * with the parser's 1d10 force damage for ending a turn inside an object kept as a free activity.
 */
export default class GhostStepTattoo extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
      name: "Ghostly Form",
      activationType: "bonus",
      activationCondition: "You can move through creatures and solid objects as if they were difficult terrain",
      addItemConsume: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: activityDuration({ units: "round", value: "1", special: "Until the end of your next turn" }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity("Inside an Object", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        activationCondition: "You end your turn in a solid object, or take 1d10 per 5 feet shunted when the form ends inside one",
        data: {
          damage: damagePatch({ parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 10, types: ["force"] })] }),
          duration: instantDuration(),
        },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Ghostly Form",
        activityMatch: "Ghostly Form",
        options: { transfer: false, expiry: "sourceEnd" },
        changes: [
          helper.damageResistanceChange("bludgeoning"),
          helper.damageResistanceChange("piercing"),
          helper.damageResistanceChange("slashing"),
          helper.unsignedAddChange("mgc", 20, "system.traits.dr.bypasses"),
          helper.conditionImmunityChange("grappled"),
          helper.conditionImmunityChange("restrained"),
        ],
      },
    ];
  }

}
