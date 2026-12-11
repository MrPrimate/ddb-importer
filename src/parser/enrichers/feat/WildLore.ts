import Generic from "./Generic";
import { limitedUses } from "../data/ActivityShapes";

/** Northlands Wild Lore: Provider feeds four people a day; DDB turns the four into uses of the feat, which it has none of. */
export default class WildLore extends Generic {

  override get override(): IDDBOverrideData {
    return {
      uses: limitedUses({ max: "", spent: null }),
    };
  }

}
