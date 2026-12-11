import Generic from "../Generic";
import { limitedUses } from "../../data/ActivityShapes";

/**
 * Transmuter (AU 2024). DDB's use count is the bare Intelligence modifier; the feature grants a
 * minimum of one use. The DDB action utility is still built by the Generic fallback.
 */
export default class EmpoweredTransmutation extends Generic {

  override get override(): IDDBOverrideData {
    return {
      retainUseSpent: true,
      uses: limitedUses({
        max: "max(1, @abilities.int.mod)",
        spent: null,
        period: "lr",
      }),
    };
  }

}
