import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Amulet of Arcane Blade (Faster, Purple Worm! Everybody Dies, Vol. 1): the weapons you wield shed dim
 * light in 5 feet, as a light on your token while the amulet is worn, and count as magical (by hand).
 * DDB's description-only utility stands, without the 5-foot area it placed.
 */
export default class AmuletOfArcaneBlade extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return { noTemplate: true };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [{
      name: "Arcane Blade",
      options: { transfer: true, description: "The weapons you wield shed dim light in a 5-foot radius and count as magical." },
      changes: [helper.upgradeChange("5", 20, "token.light.dim")],
    }];
  }

}
