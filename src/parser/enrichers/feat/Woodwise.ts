import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Humblewood Woodwise. The Survival or Nature choice comes from DDB; the feat ignores difficult
 * terrain without naming a kind, so every kind is ignored. Not getting lost stays manual.
 */
export default class Woodwise extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Woodwise",
        options: {
          transfer: true,
        },
        changes: [
          DDBEnricherData.ChangeHelper.unsignedAddChange("all", 20, "system.attributes.movement.ignoredDifficultTerrain"),
        ],
      },
    ];
  }

}
