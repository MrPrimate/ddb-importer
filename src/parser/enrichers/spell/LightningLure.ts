import DDBEnricherData from "../data/DDBEnricherData";

/**
 * DDB sends the 2014 range as Self with a 15-foot range and no area, which builds a sizeless area;
 * the lash targets one creature within 15 feet. The pull, and the damage only landing if the
 * target ends within 5 feet, are left to the table.
 */
export default class LightningLure extends DDBEnricherData {

  override get override(): IDDBOverrideData {
    return {
      data: {
        "system.target": {
          affects: { count: "1", type: "creature" },
          template: { size: "", type: "" },
        },
      },
    };
  }

}
