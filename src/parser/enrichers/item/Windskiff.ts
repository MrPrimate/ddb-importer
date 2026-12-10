import DDBEnricherData from "../data/DDBEnricherData";
import { selfRange } from "../data/ActivityShapes";

/**
 * Windskiff (Forgotten Realms: Heroes of Faerûn): DDB's 3 charges back at dawn; a Magic action and a
 * charge turn the jewelry into the sail vehicle for 1 hour. The official activity's name and self
 * range; the vehicle is text.
 */
export default class Windskiff extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Expand Use",
      data: {
        range: selfRange(),
      },
    };
  }

}
