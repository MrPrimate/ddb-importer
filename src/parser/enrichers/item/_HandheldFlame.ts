import GenericLightSource from "./GenericLightSource";
import { limitedUses } from "../data/ActivityShapes";

/** Torches and candles: lighting one spends its single use, and the item is destroyed when spent. */
export default class _HandheldFlame extends GenericLightSource {

  override get override(): IDDBOverrideData {
    return {
      uses: limitedUses({
        max: "1",
        autoDestroy: true,
      }),
    };
  }

}
