import DDBEnricherData from "../data/DDBEnricherData";
import { damagePatch, targetPatch, templatePatch } from "../data/ActivityShapes";

/** Each creature in the 30-foot-long, 1-foot-wide Line takes the damage only on a failed Dexterity save (DDB halved it). */
export default class PhalangealShot extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        damage: damagePatch({ onSave: "none" }),
        target: targetPatch({
          type: "creature",
          choice: false,
          special: "",
          template: templatePatch({ type: "line", size: "30", width: "1", units: "ft" }),
          override: true,
        }),
      },
    };
  }

}
