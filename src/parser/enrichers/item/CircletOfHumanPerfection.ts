import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Circlet of Human Perfection (Waterdeep: Dungeon of the Mad Mage): an attuned humanoid becomes an
 * attractive human of average height and weight; except for size, its statistics don't change, so
 * the worn effect makes it Medium (a human's size) until the circlet is removed. The appearance is
 * text; the parsed description utility stays.
 */
export default class CircletOfHumanPerfection extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Human Form",
      options: {
        transfer: true,
        durationSeconds: null,
        expiry: null,
        description: "You appear as an attractive human of average height and weight, and are Medium.",
      },
      changes: [DDBEnricherData.ChangeHelper.overrideChange("med", 20, "system.traits.size")],
    }];
  }

}
