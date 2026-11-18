import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Obojima Freediver. The Constitution increase and cold resistance come from DDB's modifiers. The
 * swimming speed is twice the Constitution score rounded up to the nearest 5 feet; a character who
 * already swims gets +10 feet instead, which the upgrade cannot tell apart, so that case is left
 * to the player. Holding your breath longer is description only.
 */
export default class Freediver extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Freediver: Swimming Speed",
        options: {
          transfer: true,
        },
        changes: [
          DDBEnricherData.ChangeHelper.upgradeChange("ceil(@abilities.con.value * 2 / 5) * 5", 20, "system.attributes.movement.speeds.swim"),
        ],
      },
    ];
  }

}
