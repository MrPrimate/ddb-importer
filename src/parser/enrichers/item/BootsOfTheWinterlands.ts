import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Boots of the Winterlands: DDB's Cold Resistance stays the item's effect; the official 2024 item
 * adds a "Winter Strider" effect ignoring the Difficult Terrain of ice and snow, which both printings
 * describe. Tolerating extreme cold is text.
 */
export default class BootsOfTheWinterlands extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Winter Strider",
        options: {
          transfer: true,
          description: "Difficult Terrain created by ice or snow costs you no extra movement.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.unsignedAddChange("ice", 20, "system.attributes.movement.ignoredDifficultTerrain"),
          DDBEnricherData.ChangeHelper.unsignedAddChange("snow", 20, "system.attributes.movement.ignoredDifficultTerrain"),
        ],
      },
    ];
  }

}
