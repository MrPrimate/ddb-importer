import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Tome of the Stilled Tongue: once per dawn, a Bonus Action to cast a spell written in the tome
 * without a spell slot or Verbal and Somatic components. The official item's shape: a "Cast Spell"
 * utility spending the daily use; the description parse gave it a permanent duration.
 */
export default class TomeOfTheStilledTongue extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast Spell",
      rangeSelf: true,
      data: {
        duration: instantDuration(),
      },
    };
  }

}
