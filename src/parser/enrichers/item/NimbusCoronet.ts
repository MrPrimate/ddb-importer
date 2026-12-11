import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemUses } from "./_ItemActivities";
import { activityDuration, feetRange, instantDuration } from "../data/ActivityShapes";

/**
 * Nimbus Coronet (Bigby Presents: Glory of the Giants): no damage from falling (dnd5e 6.1's falling
 * immunity). As a bonus action, teleport with what you wear and carry to a space you can see within
 * 15 feet (Cloud Step). Invoking the rune, an action once per dawn (the item's use, kept spent
 * across a re-import): cloud form for 1 minute (until
 * you are incapacitated or dismiss it), a 60-foot flying speed and resistance to bludgeoning,
 * piercing and slashing damage.
 */
export default class NimbusCoronet extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.TELEPORT;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cloud Step",
      activationType: "bonus",
      activationCondition: "Teleport with everything you wear and carry to an unoccupied space you can see",
      noConsumeTargets: true,
      targetSelf: true,
      noTemplate: true,
      data: {
        range: feetRange("15"),
        duration: instantDuration(),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Invoke the Rune", {
        activationType: "action",
        condition: "Assume a cloud form; it ends early if you are incapacitated or dismiss it (no action)",
        charges: "1",
        duration: activityDuration({ units: "minute", value: "1" }),
        effects: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const falling = helper.fallingDamageChanges("You have Immunity to falling damage.");
    return [
      ...(falling.length > 0
        ? [{ name: "Nimbus Coronet", changes: falling, options: { transfer: true, description: "You take no damage from falling." } }]
        : []),
      {
        name: "Nimbus Coronet: Cloud Form",
        activityMatch: "Invoke the Rune",
        changes: [
          helper.upgradeChange("60", 20, "system.attributes.movement.speeds.fly"),
          ...["bludgeoning", "piercing", "slashing"].map((type) => helper.damageResistanceChange(type)),
        ],
        options: { transfer: false, durationSeconds: 60, description: "Cloud form: a flying speed of 60 feet and resistance to bludgeoning, piercing and slashing damage. Ends early if you are incapacitated." },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "dawn", type: "recoverAll", formula: "" }]);
  }

}
