import DDBEnricherData from "../data/DDBEnricherData";
import { itemCheck, itemUses } from "./_ItemActivities";
import { activityDuration, specialRange, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Death's Shadow (The Griffon's Saddlebag: Book Two): necrotic immunity (DDB's). When reduced to 0
 * hit points, a shadow form with your statistics rises for 1 minute, no more than 60 feet from your
 * body: Shadow Form targets a copy of your token with 100 temporary hit points and resistance to all
 * damage but force, psychic and radiant. Surviving returns its remaining temporary hit points to you
 * as healing (by hand); losing them destroys the amulet and fails 2 death saves. Once per 7 days: 7
 * uses regaining one a day, all spent by a use. A creature can drag the veiled body 10 feet with a
 * DC 30 Strength check.
 */
export default class DeathsShadow extends DDBEnricherData {

  static FORM = "Shadow Form";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      name: DeathsShadow.FORM,
      activationType: "special",
      activationCondition: "When you are reduced to 0 hit points while wearing the amulet: a shadowy version of you rises with your equipment and statistics, and your body is veiled in shadow. Place a token for the shadow form that doesn't share your actor (an unlinked copy or a separate actor, without the Unconscious condition) and target it; a linked copy would put this on your body too. If it survives the minute, you regain hit points equal to its remaining temporary hit points; if it is defeated, the amulet is destroyed and you fail 2 death saving throws",
      overrideActivation: true,
      addItemConsume: true,
      // "can't be used again until 7 days have passed": 7 uses regaining one a day, all spent by a use
      itemConsumeValue: "@item.uses.max",
      data: {
        healing: DDBEnricherData.basicDamagePart({ customFormula: "100", types: ["temphp"] }),
        duration: activityDuration({ units: "minute", value: "1" }),
        range: specialRange("Your shadow form, within 60 feet of your body"),
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "Your shadow form",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemCheck("Move the Veiled Body", {
        ability: "str",
        dc: "30",
        condition: "A creature uses its action: on a success it moves your shadow-covered body up to 10 feet",
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Death's Shadow: Shadow Form",
        activityMatch: DeathsShadow.FORM,
        changes: DDBEnricherData.allDamageTypes(["force", "psychic", "radiant"]).map((type) => helper.damageResistanceChange(type)),
        options: {
          transfer: false,
          description: "Your shadow form has resistance to all damage that isn't force, psychic or radiant, and can't move more than 60 feet from your body. Your veiled body is immune to all damage, makes no death saving throws, can't regain hit points and can't be affected by spells or magical effects.",
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "7", [{ period: "day", type: "formula", formula: "1" }]);
  }

}
