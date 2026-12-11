import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { activityDuration, targetPatch, templatePatch, touchRange } from "../data/ActivityShapes";

/**
 * Eyedrops of Clarity (The Griffon's Saddlebag: Book Two): 1d4 + 2 doses when found (rolled at the
 * maximum, as other rolled charges). An action applies a dose to yourself or a willing creature you
 * can see within reach: a Blinded creature with eyes stops being Blinded, and for 1 hour it has
 * darkvision 30 feet (or 30 feet more) and Advantage on Wisdom (Perception) checks that rely on
 * sight: an AC5e opt-in, or without AC5e a second effect ticked with the dose.
 */
export default class EyedropsOfClarity extends DDBEnricherData {

  static APPLY = "Apply a Dose";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: EyedropsOfClarity.APPLY,
      activationType: "action",
      activationCondition: "Uncork the eyedropper and apply 1 dose to yourself or a willing creature you can see within reach. A Blinded creature that has eyes stops being Blinded (remove the condition)",
      overrideActivation: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      data: {
        range: touchRange(),
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "Yourself or a willing creature",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
        duration: activityDuration({ units: "hour", value: "1" }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const darkvision = helper.addChange("30", 20, "system.attributes.senses.ranges.darkvision");
    const seeing = "Darkvision out to 30 feet, or 30 feet more if you already have it";
    // dnd5e's card ticks only the first effect, so Clear Sight carries everything AC5e can gate; the
    // last dose deletes the item, so the fallback Advantage is shift-clicked with the dose, not applied later
    return [
      {
        name: "Eyedrops of Clarity: Clear Sight",
        activityMatch: EyedropsOfClarity.APPLY,
        ac5eOnly: true,
        changes: [darkvision],
        ac5eChanges: [
          helper.ac5eChange("optin; skill.prc; name=Keen Sight; description=A Perception check that relies on sight", 20, "flags.automated-conditions-5e.skill.advantage"),
        ],
        options: { transfer: false, durationSeconds: 3600, description: `${seeing}, and Advantage on Wisdom (Perception) checks that rely on sight.` },
      },
      {
        name: "Eyedrops of Clarity: Clear Sight",
        activityMatch: EyedropsOfClarity.APPLY,
        ac5eNever: true,
        changes: [darkvision],
        options: { transfer: false, durationSeconds: 3600, description: `${seeing}. Shift-click Keen Sight on the card to apply it as well, for the Perception Advantage.` },
      },
      {
        name: "Eyedrops of Clarity: Keen Sight",
        activityMatch: EyedropsOfClarity.APPLY,
        ac5eNever: true,
        changes: [helper.rollModeChange("system.skills.prc.roll.mode", helper.ADVANTAGE)],
        options: { transfer: false, durationSeconds: 3600, description: "Advantage on Wisdom (Perception) checks that rely on sight: roll a Perception check that doesn't rely on sight without it." },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    const uses = itemUses(this, "6");
    return { ...uses, uses: { ...uses.uses, autoDestroy: true } };
  }

}
