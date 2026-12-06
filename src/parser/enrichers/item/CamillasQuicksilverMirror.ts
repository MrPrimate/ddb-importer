import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemProperty, itemUses, removeItemCasts, removeItemSpellListEntries } from "./_ItemActivities";

/**
 * Camilla's Quicksilver Mirror (The Griffon's Saddlebag: Book Two): while attuned, an action forces
 * a creature within 30 feet that can see you to see its reflection, a DC 16 Wisdom save or your
 * choice of Frighten (Frightened of the mirror, can't look away, speed 0, for up to 1 minute) or
 * Store Reflection. The two share three uses a dawn. Taking on a stored reflection (an action,
 * free) changes your appearance as alter self's Change Appearance option, until dispelled: its own
 * activity and effect, as the alter self spell would offer its other options and an hour's
 * duration. An unattuned holder who looks into it makes the same save against being Frightened,
 * with no time limit.
 */
export default class CamillasQuicksilverMirror extends DDBEnricherData {

  static FRIGHTEN = "Frighten";
  static GAZE = "Unattuned Gaze";
  static REFLECT = "Take On a Stored Reflection";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: CamillasQuicksilverMirror.FRIGHTEN,
      activationType: "action",
      activationCondition: "Hold out the mirror: a creature within 30 feet that can see you sees its own reflection. It repeats the save at the start of each of its turns (with Advantage if it can't see the mirror); on a success it is immune for 24 hours",
      overrideActivation: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      noTemplate: true,
      targetType: "creature",
      data: {
        range: { value: "30", units: "ft", special: "", override: true },
        target: { override: true, affects: { count: "1", type: "creature", choice: false, special: "" }, template: { type: "", size: "", units: "ft", count: "", contiguous: false } },
        save: { ability: ["wis"], dc: { calculation: "", formula: "16" } },
        duration: { value: "1", units: "minute", special: "", override: true },
        visibility: { requireMagic: true },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty("Store Reflection", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["wis"], formula: "16" },
        activationType: "action",
        condition: "Hold out the mirror: on a failed save the creature's reflection is stored in the mirror (up to 3 at a time). It knows its reflection was stored",
        range: { value: "30", units: "ft" },
        charges: "1",
        noeffect: true,
        data: { visibility: { requireMagic: true } },
      }),
      itemProperty(CamillasQuicksilverMirror.GAZE, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["wis"], formula: "16" },
        condition: "You look at your reflection while holding the mirror and aren't attuned to it. Repeat the save at the start of each of your turns or when you take damage (with Advantage if you can't see the mirror); on a success you are immune for 24 hours",
        selfTarget: true,
        // the gaze is the unattuned holder's, so it must not hide until attunement
        data: { duration: { value: "", units: "spec", special: "Until a repeated save succeeds", override: true }, visibility: { requireMagic: false } as I5eActivity["visibility"] },
      }),
      itemActivity(CamillasQuicksilverMirror.REFLECT, DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        noeffect: false,
        data: { duration: { value: "", units: "spec", special: "Until dispelled", override: true } },
      }, {
        activationOverride: { type: "action", value: 1, condition: "Look into the mirror: your reflection becomes a stored one, which is then lost, and your appearance changes as the alter self spell's Change Appearance option. Doesn't count against the mirror's uses" },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const description = "Frightened of the mirror, unable to look away from it (or let go of it, if holding it), and speed 0. Repeat the save at the start of each turn, ending the effect on a success.";
    const frightened = {
      name: "Quicksilver Reflection",
      statuses: ["Frightened"],
      changes: DDBEnricherData.ChangeHelper.speedCapChanges(0),
    };
    return [
      {
        ...frightened,
        activityMatch: CamillasQuicksilverMirror.FRIGHTEN,
        options: { transfer: false, durationSeconds: 60, description },
      },
      {
        ...frightened,
        activityMatch: CamillasQuicksilverMirror.GAZE,
        options: { transfer: false, durationSeconds: null, expiry: null, description: `${description} Repeat it also whenever you take damage.` },
      },
      {
        name: "Stored Reflection",
        activityMatch: CamillasQuicksilverMirror.REFLECT,
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: null,
          description: "Your physical form takes on the appearance of a reflection stored in the mirror, as the alter self spell's Change Appearance option, until dispelled.",
        },
      },
    ];
  }

  override async cleanup(): Promise<void> {
    // the stored reflection is the enricher's own activity, not the alter self spell's options
    removeItemCasts(this.data, ["Alter Self"]);
    removeItemSpellListEntries(this, ["Alter Self"]);
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "3", [{ period: "dawn", type: "recoverAll" }]);
  }

}
