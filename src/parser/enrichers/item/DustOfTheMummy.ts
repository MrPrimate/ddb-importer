import DDBEnricherData from "../data/DDBEnricherData";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Dust of the Mummy (Infernal Machine Rebuild): a DC 12 Constitution save or cursed with mummy rot
 * until remove curse or similar magic ends it. The parser read the save's duration as a turn. The
 * Mummy Rot effect is Cursed with healing immunity (no regaining hit points, as the Deadly Serum).
 * The hit point maximum loss every 24 hours is text: a "maximum" damage part lowers hp.tempmax,
 * which a long rest clears, while mummy rot outlasts one.
 */
export default class DustOfTheMummy extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        duration: specialDuration("Until removed by remove curse or similar magic"),
      },
    };
  }

  override get clearAutoStatusEffect(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Mummy Rot",
        statuses: ["Cursed"],
        changes: [DDBEnricherData.ChangeHelper.damageImmunityChange("healing", 30)],
        options: {
          transfer: false,
          durationSeconds: null,
          description: "Cursed with mummy rot: you can't regain hit points (the DM withholds a long rest's hit point recovery, which dnd5e restores directly), and your hit point maximum decreases by 10 (3d6) for every 24 hours that elapse; at 0 you die and turn to dust. Lasts until removed by remove curse or similar magic.",
        },
      },
    ];
  }

}
