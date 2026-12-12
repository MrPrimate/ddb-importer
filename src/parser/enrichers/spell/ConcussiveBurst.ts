import DDBEnricherData from "../data/DDBEnricherData";
import { damagePatch } from "../data/ActivityShapes";

/**
 * DDB's higher-level data adds "2d4 + 1" per slot level above 1st, while its text (and the
 * definition's own note) says the damage increases by 2d4, so the save's damage is written out
 * from the text. Deafened lasts until the end of the caster's next turn.
 */
export default class ConcussiveBurst extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      data: {
        damage: damagePatch({
          onSave: "half",
          parts: [
            DDBEnricherData.basicDamagePart({
              number: 2,
              denomination: 4,
              type: "force",
              scalingMode: "whole",
              scalingNumber: 2,
            }),
          ],
        }),
      },
    };
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Concussive Burst: Deafened",
        statuses: ["Deafened"],
        options: {
          expiry: "sourceEnd",
        },
      },
    ];
  }

}
