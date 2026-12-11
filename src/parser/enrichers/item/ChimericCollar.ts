import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemUses } from "./_ItemActivities";
import { activityDuration, feetRange, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Chimeric Collar (The Griffon's Saddlebag: Book Two): an action puts the collar on a willing Medium
 * or smaller creature and, for a friendly beast companion or familiar, bonds it to you. Once per
 * dawn, a bonus action enlarges the bonded creature within 30 feet for up to 1 minute: it becomes
 * Large, gains 2d10 + 4 temporary hit points, understands Draconic and grows a second head, and its
 * Attack action makes two attacks (or it can Multiattack). It ends at 0 hit points or when you end
 * it as a bonus action.
 */
export default class ChimericCollar extends DDBEnricherData {

  static ENLARGE = "Chimeric Growth";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      name: ChimericCollar.ENLARGE,
      activationType: "bonus",
      activationCondition: "Speak the command word while you can see the bonded creature (not a polymorphed or otherwise transformed creature); end it early as a bonus action",
      overrideActivation: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      noTemplate: true,
      targetType: "creature",
      data: {
        healing: DDBEnricherData.basicDamagePart({ number: 2, denomination: 10, bonus: "4", types: ["temphp"] }),
        range: feetRange("30"),
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "The creature bonded to the collar",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
        duration: activityDuration({ units: "minute", value: "1" }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Place the Collar", {
        activationType: "action",
        condition: "Place the collar on a willing Medium or smaller creature; speak the command word to bond a friendly beast companion or familiar to you until the collar is removed. A creature gains the benefits of only one magical collar at a time",
        range: feetRange("5"),
        targetCreature: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Chimeric Growth",
        activityMatch: ChimericCollar.ENLARGE,
        changes: [
          DDBEnricherData.ChangeHelper.overrideChange("lg", 20, "system.traits.size"),
          // it understands Draconic but gains no speech; dnd5e splits the custom list on semicolons
          DDBEnricherData.ChangeHelper.unsignedAddChange(";Understands Draconic", 20, "system.traits.languages.custom"),
        ],
        options: {
          transfer: false,
          description: "Large, understands Draconic, and has a second head. When it takes the Attack action it can make two attacks, or it can take the Multiattack action instead. Ends after 1 minute, at 0 hit points, or when the collar's wearer ends it as a bonus action.",
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "dawn", type: "recoverAll" }]);
  }

}
