import DDBEnricherData from "../data/DDBEnricherData";
import { damagePatch } from "../data/ActivityShapes";

/**
 * A success still takes the full 2d6 Force damage (DDB halved it); a failure also Stuns the target
 * until the end of its next turn. The extra target of each higher slot is left to the table.
 */
export default class DazingBlast extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        damage: damagePatch({ onSave: "full" }),
      },
    };
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Dazing Blast: Stunned",
        statuses: ["Stunned"],
        options: {
          durationSeconds: null,
          expiry: "targetEnd",
        },
      },
    ];
  }

}
