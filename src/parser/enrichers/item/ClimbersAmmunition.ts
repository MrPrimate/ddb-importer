import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration, selfRange } from "../data/ActivityShapes";

/**
 * Climber's Ammunition (D&D Beyond Drops), the arrow, bolt, needle and bullet records: hitting a
 * solid surface attaches the piece and trails a magic rope for 1 hour (dismissed with no action). The
 * parsed utility describing it took an action; it happens on the hit. A creature hit takes no damage,
 * so the piece replaces the firing weapon's damage with 0 (dnd5e still adds a magic weapon's bonus).
 * The unmunched root, typed as a longbow, is left as parsed.
 */
export default class ClimbersAmmunition extends DDBEnricherData {

  get isAmmunition(): boolean {
    return this.data.type === "consumable";
  }

  // a creature hit takes no damage: the piece replaces the weapon's damage with 0
  override get override(): IDDBOverrideData {
    if (!this.isAmmunition) return {};
    return {
      data: {
        system: {
          damage: {
            base: DDBEnricherData.basicDamagePart({ customFormula: "0", types: ["piercing"] }),
            replace: true,
          },
        },
      },
    };
  }

  override get activity(): IDDBActivityData | null {
    if (!this.isAmmunition) return null;
    return {
      name: "Climbing Rope",
      activationType: "special",
      activationCondition: "When the ammunition hits a solid surface (a creature hit takes no damage and the piece breaks; a magic weapon's bonus still rolls, zero it by hand)",
      data: {
        range: selfRange(),
        duration: activityDuration({ units: "hour", value: "1", special: "Or until you dismiss it (no action required)" }),
      },
    };
  }

}
