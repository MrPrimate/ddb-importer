import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty, itemUses } from "./_ItemActivities";
import { activityDuration, activityTemplate, instantDuration, selfRange } from "../data/ActivityShapes";

/**
 * Frostglow Weapon (Book of Ebon Tides), the dagger and rapier: once per dawn, a bonus action command
 * word sheds a chilling light, and every creature within 30 feet makes a DC 15 Constitution save,
 * paralyzed on a failure and with its speed reduced to 0 on a success, until the start of your next
 * turn. It replaces DDB's parsed "Save", and the attack loses the property's 1 round duration. The
 * unmunched "Frostglow Weapon" family root keeps its parse.
 */
export default class FrostglowWeapon extends DDBEnricherData {

  static LIGHT = "Chilling Light";

  get isRoot(): boolean {
    return String(foundry.utils.getProperty(this.ddbParser, "ddbName") ?? "") === "Frostglow Weapon";
  }

  override get activity(): IDDBActivityData | null {
    if (this.isRoot) return null;
    return {
      primaryOnly: true,
      data: { duration: instantDuration() },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.isRoot) return [];
    return [
      itemProperty(FrostglowWeapon.LIGHT, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["con"], dc: "15" },
        activationType: "bonus",
        condition: "Speak the command word: each creature within 30 feet is paralyzed on a failure, or has its speed reduced to 0 on a success, until the start of your next turn",
        template: activityTemplate({ type: "radius", size: "30" }),
        range: selfRange(),
        charges: "1",
        requireMagic: true,
        data: {
          duration: activityDuration({ units: "round", value: "1" }),
        },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (this.isRoot) return [];
    const helper = DDBEnricherData.ChangeHelper;
    return [
      // dnd5e's effect tray preselects the first effect whatever each target's save, so the one that
      // applies on either result comes first, and Paralyzed is named for the failures only
      {
        name: "Frostglow: Chilled (Speed 0)",
        activityMatch: FrostglowWeapon.LIGHT,
        onSave: true,
        options: { transfer: false, durationSeconds: 6, expiry: "sourceStart", description: "Speed 0 until the start of the frostglow wielder's next turn, on a failed or successful save." },
        changes: [helper.movementMultiplierChange("0")],
      },
      {
        name: "Frostglow: Paralyzed (Failed Saves Only)",
        activityMatch: FrostglowWeapon.LIGHT,
        statuses: ["paralyzed"],
        options: { transfer: false, durationSeconds: 6, expiry: "sourceStart", description: "Paralyzed until the start of the frostglow wielder's next turn. Apply only to the creatures that failed the save." },
      },
    ];
  }

  override get override(): IDDBOverrideData | null {
    if (this.isRoot) return null;
    return {
      // DDB sends the item no limited use, so on a character import this is its only use
      ...itemUses(this, "1", [{ period: "dawn", type: "recoverAll", formula: "" }]),
      func: ({ enricher }) => {
        const activities = (enricher.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
        for (const [id, activity] of Object.entries(activities)) {
          if (activity.type === "save" && activity.name === "Save") delete activities[id];
        }
      },
    };
  }

}
