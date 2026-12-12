import DDBEnricherData from "../../data/DDBEnricherData";
import { classLevelVisibility, itemUsesTarget } from "../../data/ActivityShapes";

/**
 * Shared helpers for Illrigger features: the Baleful Interdict seal pool, the Invoke Hell use,
 * the interdict save DC and boon level gating.
 *
 * The leading underscore keeps this out of the name lookup - pascalCase of a DDB feature name
 * can never start with one - while still being exported by the generated barrel.
 */
export default class _Illrigger extends DDBEnricherData {

  static SEAL_POOL = "Baleful Interdict";

  static INVOKE_HELL = "Invoke Hell";

  /**
   * The interdict save DC: 8 + proficiency bonus + Charisma modifier, as save builder fields. The
   * empty `dc` clears any fixed formula the parser read.
   */
  static INTERDICT_DC = { calculation: "cha", dc: "" };

  static ILLRIGGER_LEVEL = "@classes.illrigger.levels";

  /** Consumption fields that spend seals from the Baleful Interdict pool. */
  static sealConsume(value: number | string = 1): Partial<IDDBActivityData> {
    return {
      addItemConsume: true,
      itemConsumeTargetName: _Illrigger.SEAL_POOL,
      itemConsumeValue: value,
    };
  }

  /** Consumption fields that spend the shared Invoke Hell use. */
  static invokeHellConsume(): Partial<IDDBActivityData> {
    return {
      addItemConsume: true,
      itemConsumeTargetName: _Illrigger.INVOKE_HELL,
      itemConsumeValue: 1,
    };
  }

  /** An extra consumption target spending seals, for activities that already spend another pool. */
  static sealConsumeTarget(value: number | string = 1): I5eConsumptionTarget {
    return itemUsesTarget(`${value}`, _Illrigger.SEAL_POOL);
  }

  /**
   * Activity visibility for an interdiction boon learned at a later illrigger level. DDB ships
   * every boon's action with the 7th-level interdiction feature, so without this a 7th-level
   * character sees the 13th and 18th-level boons too.
   */
  static boonVisibility(min: number): { visibility: I5eActivityVisibility } {
    return {
      visibility: classLevelVisibility("illrigger", min),
    };
  }

}
