import DDBEnricherData from "../data/DDBEnricherData";
import { consumableStub } from "./_ItemActivities";
import { feetRange } from "../data/ActivityShapes";

/**
 * Grenade of Remorse (Grim Hollow Campaign Guide): one throw, a Magic action hurling it at a point
 * up to 30 feet away to explode in a 20 foot radius sphere; each Aberration, Fiend and Undead in it
 * makes a DC 17 Constitution save against 8d6 Psychic damage, half on a success.
 */
export default class GrenadeOfRemorse extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Hurl Grenade",
      activationType: "action",
      activationCondition: "Only Aberration, Fiend, and Undead creatures within the area make the save",
      overrideActivation: true,
      addItemConsume: true,
      data: {
        range: feetRange("30"),
        target: {
          affects: { type: "creature", count: "", choice: false, special: "Each Aberration, Fiend, and Undead creature in the area" },
          template: { contiguous: false, type: "sphere", size: "20", units: "ft", count: "1", width: "", height: "" },
          override: true,
          prompt: true,
        },
        damage: { onSave: "half" },
      } as Partial<I5eActivity>,
    };
  }

  override get documentStub(): IDDBDocumentStub {
    return consumableStub();
  }

  // one of the stack per throw, kept at quantity 0 so the last throw's card stays usable; an
  // instant throw needs no effect tracking it
  override get override(): IDDBOverrideData {
    return { spendOwnQuantity: true, trackingEffect: false };
  }

}
