import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import DragonsBreath from "./DragonsBreath";
import { damagePatch } from "../../data/ActivityShapes";

/** The claw's extra dice are of the Draconic Origin type, as the half-dragon's Dragon's Breath. */
export default class Claw extends _MonsterFeatureSupport {

  override get activity(): IDDBActivityData | null {
    const part = DragonsBreath.originPart(this.text);
    if (!part) return null;
    return { data: { damage: damagePatch({ parts: [part] }) } };
  }

}
