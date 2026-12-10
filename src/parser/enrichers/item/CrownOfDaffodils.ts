import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Crown of Daffodils (Humblewood Tales): its daffodils are the item's uses (up to 4, 1d4 bloom at
 * dawn). While one blooms the wearer has +1 to ability checks and saving throws (DDB had checks only);
 * an action gives a daffodil to another creature, which gains the same bonus for the hour before it
 * withers. The d20 for the crown withering when the last daffodil goes is the activity's roll.
 */
export default class CrownOfDaffodils extends DDBEnricherData {

  static BESTOW = "Bestow a Daffodil";

  override get activity(): IDDBActivityData {
    return {
      name: CrownOfDaffodils.BESTOW,
      activationType: "action",
      activationCondition: "Remove a daffodil and give it to another creature, which can affix it to itself. When the last daffodil is removed, roll the d20: on a 1 the crown withers away and is destroyed",
      overrideActivation: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      targetType: "creature",
      targetCount: 1,
      noTemplate: true,
      data: {
        range: { value: null, units: "touch", special: "", override: true },
        duration: activityDuration({ units: "hour", value: "1" }),
        roll: { prompt: false, visible: true, formula: "1d20", name: "The Last Daffodil" },
      },
    };
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const changes = [
      helper.unsignedAddChange("+1", 20, "system.rolls.ability.check.bonus"),
      helper.unsignedAddChange("+1", 20, "system.rolls.ability.save.bonus"),
    ];
    return [
      {
        name: "Crown of Daffodils",
        changes,
        options: { transfer: true, durationSeconds: null, expiry: null, description: "+1 bonus to ability checks and saving throws while the crown has at least one daffodil in bloom. Disable this effect while it has none." },
      },
      {
        name: "Crown of Daffodils: Daffodil",
        activityMatch: CrownOfDaffodils.BESTOW,
        changes,
        options: { transfer: false, durationSeconds: 3600, description: "+1 bonus to ability checks and saving throws until the freshly plucked daffodil withers, 1 hour after it was removed from the crown." },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "4", [{ period: "dawn", type: "formula", formula: "1d4" }]);
  }

}
