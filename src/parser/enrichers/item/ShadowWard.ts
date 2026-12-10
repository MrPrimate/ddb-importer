import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Shadow Ward (The Griffon's Saddlebag: Book One): Advantage on Dexterity (Stealth) checks (an effect;
 * DDB's modifier carries a restriction, so the parse builds none). 3 charges, 1d3 back at dusk (DDB's):
 * when an attack roll hits you, a Reaction and a charge halve its damage and teleport you up to 30 feet
 * (Plume of Smoke, DDB's reaction without its area).
 */
export default class ShadowWard extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.TELEPORT;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Plume of Smoke",
      activationType: "reaction",
      activationCondition: "You are hit by an attack roll: halve the attack's damage against you (round down) and teleport to an unoccupied space you can see within 30 feet",
      overrideActivation: true,
      targetSelf: true,
      noTemplate: true,
      overrideTarget: true,
      data: {
        range: { value: "30", units: "ft", special: "", override: true },
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Shadow Ward: Stealth",
      changes: [DDBEnricherData.ChangeHelper.rollModeChange("system.skills.ste.roll.mode", DDBEnricherData.ChangeHelper.ADVANTAGE)],
      options: {
        transfer: true,
        durationSeconds: null,
        expiry: null,
        description: "Advantage on Dexterity (Stealth) checks while wearing the cloak.",
      },
    }];
  }

}
