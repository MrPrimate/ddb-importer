import Teleport from "../Generic/Teleport";

/**
 * The sphere is centred on Tasha, so the save has a self range; the parser reads the teleport's
 * "within 60 feet of herself" as the save's range. The teleport afterwards is the Teleport rider.
 */
export default class ArcaneRebuff extends Teleport {

  override get activity(): IDDBActivityData | null {
    if (!(/\bradius sphere centered on herself\b/i).test(this.text)) return super.activity;
    return { primaryOnly: true, rangeSelf: true };
  }

}
