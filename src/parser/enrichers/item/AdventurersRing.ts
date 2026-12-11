import DDBEnricherData from "../data/DDBEnricherData";
import { durationPatch, selfRange, targetPatch } from "../data/ActivityShapes";

/**
 * Adventurer's Ring (Forgotten Realms: Heroes of Faerûn): while its cover is open the ring sheds
 * bright light in a 20-foot radius and dim light 20 feet beyond; a Bonus Action opens or closes it. A
 * free self toggle applying the light, as the Bright Fungal Cloak (the parse put a 20-foot area on
 * the activity).
 */
export default class AdventurersRing extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Open the Cover",
      activationType: "bonus",
      overrideActivation: true,
      noConsumeTargets: true,
      noTemplate: true,
      data: {
        duration: durationPatch({ units: "spec", special: "Until you close the cover as a Bonus Action", override: true }),
        range: selfRange(),
        target: targetPatch({ type: "self", count: "", choice: false, special: "", override: true }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Ring Light",
        options: { transfer: false, description: "Bright light in a 20-foot radius and dim light for an additional 20 feet." },
        changes: [
          DDBEnricherData.ChangeHelper.upgradeChange("20", 20, "token.light.bright"),
          DDBEnricherData.ChangeHelper.upgradeChange("40", 20, "token.light.dim"),
        ],
      },
    ];
  }

}
