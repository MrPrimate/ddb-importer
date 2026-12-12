import DDBEnricherData from "../../data/DDBEnricherData";
import { damagePatch } from "../../data/ActivityShapes";

/**
 * Annihilation Field: DDB prints "or half a s much damage on a successful one", which the parser
 * does not read as half damage, so the save is set to half on a success.
 */
export default class AnnihilationField extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        damage: damagePatch({ onSave: "half" }),
      },
    };
  }

}
