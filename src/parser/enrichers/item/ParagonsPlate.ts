import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Paragon's Plate (Grim Hollow Campaign Guide): Immunity to the Unconscious condition, so at 0 Hit
 * Points you still make Death Saving Throws but can move and act; if you die you can keep acting for
 * up to 1 minute without speaking or casting. Curse: you automatically fail all Death Saving Throws
 * while attuned (left to the table, as dnd5e has no automatic failure).
 */
export default class ParagonsPlate extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Paragon's Plate",
      changes: [DDBEnricherData.ChangeHelper.conditionImmunityChange("unconscious")],
      options: {
        transfer: true,
        description: "Immunity to the Unconscious condition. At 0 Hit Points you still make Death Saving Throws but can move and act. Curse: you automatically fail all Death Saving Throws.",
      },
    }];
  }

}
