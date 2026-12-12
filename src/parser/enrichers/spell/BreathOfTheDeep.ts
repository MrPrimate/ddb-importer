import DDBEnricherData from "../data/DDBEnricherData";
import { damagePatch } from "../data/ActivityShapes";

/**
 * The water deals its damage once, with no save, and leaves the target unable to talk or use verbal
 * components for the duration: the Silenced status, which midi reads to stop verbal spells.
 */
export default class BreathOfTheDeep extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        damage: damagePatch({ onSave: "none" }),
      },
    };
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Breath of the Deep: Silenced",
        activityMatch: "Cast",
        statuses: ["Silenced"],
        options: {
          description: "Sea water fills your mouth: you can't talk or use the verbal components of spells.",
        },
      },
    ];
  }

}
