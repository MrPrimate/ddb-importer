import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Lord's Ensemble (Waterdeep: Dragon Heist): it works only within Waterdeep and its sewers, so the
 * robe's ring of free action is a disabled effect to enable there (Difficult Terrain costs no extra
 * movement, as the Ring of Free Action enricher). The helm's and amulet's protections from
 * divination and the illusory build are text; the parsed description utility stays.
 */
export default class LordsEnsemble extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Lord's Robe: Free Action",
      options: {
        transfer: true,
        disabled: true,
        durationSeconds: null,
        expiry: null,
        description: "Within Waterdeep and its sewers: Difficult Terrain costs you no extra movement, and magic can't reduce your Speeds or give you the Paralyzed or Restrained condition. Enable this effect in the city.",
      },
      changes: [
        DDBEnricherData.ChangeHelper.unsignedAddChange("all", 20, "system.attributes.movement.ignoredDifficultTerrain"),
      ],
    }];
  }

}
