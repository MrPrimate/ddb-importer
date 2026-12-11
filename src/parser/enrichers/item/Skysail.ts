import DDBEnricherData from "../data/DDBEnricherData";
import { finishOwnUseCasts, itemFeature, itemUses, ownUseCasts } from "./_ItemActivities";
import { actionActivation, durationPatch, specialDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Skysail (Tal'Dorei Campaign Setting Reborn): with its wings open and riding it, you glide with a
 * flying speed of 60 feet, descending at least 10 feet each turn and never gaining altitude (an effect
 * you apply while riding: DDB's flight was always on). While in contact with it, fly on yourself as an
 * action for 1 minute without concentration, once per dawn (its own use). Retracted, its pole is a
 * quarterstaff (by hand).
 */
export default class Skysail extends DDBEnricherData {

  static GLIDE = "Glide";

  static CASTS = [{
    spell: "Fly",
    activation: actionActivation("On yourself, while in contact with the skysail; it ends if you lose contact"),
    duration: durationPatch({ units: "minute" as const, value: "1", special: "" }),
    range: { value: "", units: "self" as const },
    target: targetPatch({
      type: "self",
      count: "",
      choice: false,
      special: "",
      template: templatePatch({ count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" }),
      prompt: false,
    }) as Omit<I5eActivityTarget, "override">,
  }];

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(Skysail.GLIDE, {
        condition: "Open the wings and ride the skysail: descend at least 10 feet by the end of each of your turns; you can't gain altitude",
        duration: specialDuration("While riding with the wings open"),
        effects: true,
      }),
      ...ownUseCasts(this, Skysail.CASTS),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Skysail: Gliding",
      activityMatch: Skysail.GLIDE,
      changes: [DDBEnricherData.ChangeHelper.upgradeChange("60", 20, "system.attributes.movement.speeds.fly")],
      options: { transfer: false, durationSeconds: null, expiry: null, description: "A flying speed of 60 feet while gliding on the skysail; you must descend at least 10 feet by the end of each of your turns and can't gain altitude." },
    }];
  }

  override async cleanup(): Promise<void> {
    finishOwnUseCasts(this, Skysail.CASTS);
  }

  override get override(): IDDBOverrideData {
    return { ...itemUses(this, "1", [{ period: "dawn", type: "recoverAll", formula: "" }]), retainActivityUseSpent: true };
  }
}
