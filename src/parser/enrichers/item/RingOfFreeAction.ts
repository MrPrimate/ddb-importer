import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Ring of Free Action: Difficult Terrain costs no extra movement, and magic can't reduce your
 * Speeds or give you the Paralyzed or Restrained condition. DDB sends no modifiers. The official 2024
 * ring's effect: every difficult terrain ignored. The "by magic" protection stays text, as an
 * always-on condition immunity would also stop a mundane net or shackles (the 2014 official ring has
 * no effect).
 */
export default class RingOfFreeAction extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Free Action",
        options: {
          transfer: true,
          description: "Difficult Terrain costs you no extra movement. Magic can't reduce your Speeds or give you the Paralyzed or Restrained condition: remove such effects by hand.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.unsignedAddChange("all", 20, "system.attributes.movement.ignoredDifficultTerrain"),
        ],
      },
    ];
  }

}
