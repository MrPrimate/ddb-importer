import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { activityRoll } from "../data/ActivityShapes";

/**
 * Devilbone Button (The Crooked Moon Part One), whose +1 to saving throws DDB's effect carries.
 *
 * - Improbable Luck: turning a failed save into a success spends the button's use, regained at
 *   dusk.
 * - Protective Bone: the Hit Point maximum rises by 5 + your Constitution modifier (DDB's modifier
 *   has no effect).
 * - Diabolic Curse: a d100 after each Long Rest, the button going missing on a roll at or under 1 +
 *   the times Improbable Luck has been used (counted by hand).
 */
export default class DevilboneButton extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Improbable Luck",
      activationType: "special",
      activationCondition: "You fail a saving throw while wearing the button: succeed instead. Diabolic Curse's chance rises by 1",
      overrideActivation: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Diabolic Curse", {
        activationType: "longRest",
        condition: "When you finish a Long Rest: on a roll at or under 1 + the times you have used Improbable Luck, the button is missing, your attunement ends, and a devil (CR your level + 3, at most 20) seeks to destroy you",
        roll: activityRoll({ formula: "1d100", name: "Diabolic Curse" }),
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Protective Bone",
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "Your Hit Point maximum increases by 5 + your Constitution modifier.",
        },
        changes: [DDBEnricherData.ChangeHelper.unsignedAddChange("5 + @abilities.con.mod", 20, "system.attributes.hp.bonuses.overall")],
      },
    ];
  }

}
