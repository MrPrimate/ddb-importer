import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemUses } from "./_ItemActivities";
import { activitySave, feetRange, instantDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Chronomancer's Eyepiece (The Griffon's Saddlebag: Book Two): 5 charges regaining 1d4 + 1 at dawn.
 * As a reaction at the end of another creature's turn, a charge warps time around it (within 60
 * feet, seen): Past teleports it back to where it began its turn (a willing target, or an unwilling
 * one failing a DC 16 Charisma save), Future lets a willing target move again up to half its speed
 * without provoking opportunity attacks, after which its speed is halved until the end of its next
 * turn.
 */
export default class ChronomancersEyepiece extends DDBEnricherData {

  static FUTURE = "Future";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Past",
      activationType: "reaction",
      activationCondition: "At the end of another creature's turn: it teleports back to the space it was in at the start of its turn, or the nearest unoccupied space. A willing target doesn't save",
      overrideActivation: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      noTemplate: true,
      targetType: "creature",
      data: {
        range: feetRange("60"),
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
        save: activitySave({ ability: ["cha"], dc: "16" }),
        duration: instantDuration(),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(ChronomancersEyepiece.FUTURE, {
        activationType: "reaction",
        charges: "1",
        condition: "At the end of another creature's turn: a willing target can immediately move up to half its speed without provoking opportunity attacks",
        range: feetRange("60"),
        targetCreature: true,
        effects: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Chronomancer's Eyepiece: Slowed Future",
        activityMatch: ChronomancersEyepiece.FUTURE,
        changes: [DDBEnricherData.ChangeHelper.movementMultiplierChange("0.5", 50)],
        options: { transfer: false, durationSeconds: 12, expiry: "targetEnd", description: "After moving with the eyepiece's Future, its speed is halved until the end of its next turn." },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "5", [{ period: "dawn", type: "formula", formula: "1d4 + 1" }]);
  }

}
