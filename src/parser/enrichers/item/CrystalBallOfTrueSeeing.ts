import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Crystal Ball of True Seeing: the Truesight (120 feet) works only while you scry with the ball,
 * centred on the spell's sensor. DDB's modifier would give the bearer permanent Truesight, so the
 * automatic effect is dropped, as the official items have none; the Scrying cast is DDB's.
 */
export default class CrystalBallOfTrueSeeing extends DDBEnricherData {

  override get clearAutoEffects(): boolean {
    return true;
  }

}
