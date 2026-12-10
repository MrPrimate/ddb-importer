import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Festerwood Buckler (The Griffon's Saddlebag: Book One): held, its pustules shed Bright Light in 5
 * feet and Dim Light 5 feet beyond (a token light effect). When a creature you can see within 5 feet
 * misses you with an attack roll, a Reaction bashes it: DC 13 Dexterity save or 1d4 + 1 Acid damage
 * (Bash, DDB's save).
 */
export default class FesterwoodBuckler extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Bash",
      activationType: "reaction",
      activationCondition: "A creature you can see within 5 feet of you misses you with an attack roll",
      overrideActivation: true,
      noTemplate: true,
      overrideTarget: true,
      targetType: "creature",
      data: {
        range: { value: "5", units: "ft", special: "", override: true },
        damage: { onSave: "none" },
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [{
      name: "Festerwood Buckler: Light",
      options: { transfer: true, description: "Bright Light in a 5-foot radius and Dim Light for an additional 5 feet while you hold the shield." },
      tokenChanges: [
        helper.upgradeChange(5, 20, "token.light.bright"),
        helper.upgradeChange(10, 20, "token.light.dim"),
      ],
    }];
  }

}
