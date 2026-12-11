import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemUses, setItemCastCharges, setItemCastDetails, setItemCastUses } from "./_ItemActivities";
import { activityRoll, feetRange, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Wheel of Stars (Acquisitions Incorporated, a component of the Orrery of the Wanderer): +1 to
 * Wisdom saving throws (DDB's modifier), and dancing lights, guidance or message as an action at
 * will. Portent of the Stars is a reaction once per dawn with its own use: a creature within 60
 * feet rolls a d10 and you add it to or subtract it from its attack roll, save or check. Alter
 * Gravity casts fly on yourself or levitate (save DC 15) once per dawn, the item's one use shared
 * by the two casts. The casts are DDB's item spells or the ones read from the description.
 */
export default class WheelOfStars extends DDBEnricherData {

  static CANTRIPS = ["Dancing Lights", "Guidance", "Message"];

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Portent of the Stars", {
        activationType: "reaction",
        period: "dawn",
        targetCreature: true,
        range: feetRange("60"),
        condition: "A creature you can see within 60 feet makes an attack roll, saving throw or ability check: add or subtract the d10 (your choice)",
        roll: activityRoll({ formula: "1d10", name: "Portent" }),
      }),
    ];
  }

  override async cleanup(): Promise<void> {
    const data = this.data as { system?: { activities?: Record<string, I5eActivity> } };
    setItemCastUses(data, { unlimited: WheelOfStars.CANTRIPS });
    setItemCastCharges(data, [{ spell: "Fly", charges: 1 }, { spell: "Levitate", charges: 1, dc: 15 }]);
    setItemCastDetails(data, {
      Fly: {
        range: { value: "", units: "self" },
        target: targetPatch({
          type: "self",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" }),
        }),
      },
    });
  }

  // the once-per-dawn use the text gives; DDB's live record can leave it out
  override get override(): IDDBOverrideData {
    return { ...itemUses(this, "1", [{ period: "dawn", type: "recoverAll" }]), retainActivityUseSpent: true };
  }

}
