import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty, itemUses } from "./_ItemActivities";
import { activityDuration, instantDuration } from "../data/ActivityShapes";

/**
 * Ghost Armor (Book of Ebon Tides), every armor record: a bonus action command word lets you move
 * incorporeally for 1 round, through creatures and objects as difficult terrain, a number of rounds
 * per day equal to your level (the item's uses). Ending your turn inside an object deals 1d10 force,
 * the parsed damage, now its own free activity.
 */
export default class GhostArmor extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Move Incorporeally",
      activationType: "bonus",
      activationCondition: "Move through other creatures and objects as if they were difficult terrain",
      overrideActivation: true,
      addItemConsume: true,
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: activityDuration({ units: "round", value: "1" }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty("Ending Inside an Object", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        condition: "You end your turn inside an object while moving incorporeally",
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 10, types: ["force"] })],
        selfTarget: true,
        noeffect: true,
        data: { duration: instantDuration() },
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    // rounds per day equal to your level; DDB sends no limited use
    return itemUses(this, "@details.level", [{ period: "day", type: "recoverAll", formula: "" }]);
  }

}
