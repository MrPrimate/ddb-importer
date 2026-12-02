import DDBEnricherData from "../data/DDBEnricherData";
import { dropCastFallback, finishOwnUseCasts, itemFeature, itemUses, ownUseCasts } from "./_ItemActivities";

/**
 * Skysail (Tal'Dorei Campaign Setting Reborn): with its wings open and riding it, you glide with a
 * flying speed of 60 feet, descending at least 10 feet each turn and never gaining altitude (an effect
 * you apply while riding: DDB's flight was always on). While in contact with it, fly on yourself as an
 * action for 1 minute without concentration, once per dawn (its own use; the Cast Fly utility spends
 * the item's use, kept spent across a re-import, when the spell is not in the compendium). Retracted,
 * its pole is a quarterstaff (by hand).
 */
export default class Skysail extends DDBEnricherData {

  static GLIDE = "Glide";

  static FALLBACK = "Cast Fly";

  static CASTS = [{
    spell: "Fly",
    activation: { type: "action" as const, value: 1, condition: "On yourself, while in contact with the skysail; it ends if you lose contact" },
    duration: { value: "1", units: "minute" as const, special: "" },
    range: { value: "", units: "self" as const },
    target: {
      prompt: false,
      affects: { count: "", type: "self", choice: false, special: "" },
      template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
    } as Omit<I5eActivityTarget, "override">,
  }];

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: Skysail.FALLBACK,
      activationType: "action",
      activationCondition: "Cast fly on yourself for 1 minute without concentration, while in contact with the skysail",
      addItemConsume: true,
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
      data: { duration: { value: "1", units: "minute", special: "", override: true } },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(Skysail.GLIDE, {
        condition: "Open the wings and ride the skysail: descend at least 10 feet by the end of each of your turns; you can't gain altitude",
        duration: { value: "", units: "spec", special: "While riding with the wings open" },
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
    dropCastFallback(this, Skysail.CASTS[0].spell, Skysail.FALLBACK);
  }

  override get override(): IDDBOverrideData {
    return { ...itemUses(this, "1", [{ period: "dawn", type: "recoverAll", formula: "" }]), retainActivityUseSpent: true };
  }

}
