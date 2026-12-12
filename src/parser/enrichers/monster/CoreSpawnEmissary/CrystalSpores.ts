import OngoingDamage from "../Generic/OngoingDamage";
import { targetPatch, templatePatch } from "../../data/ActivityShapes";

/**
 * "A 15-foot-radius cloud of toxic crystalline spores extends out from the emissary ... must succeed
 * on a DC 14 Constitution saving throw or become poisoned. While poisoned in this way, a creature
 * takes 11 (2d10) poison damage at the start of each of its turns": the failure deals nothing
 * itself, so the save keeps only the Poisoned condition, in the cloud around the emissary, and the
 * poison is the Ongoing Damage activity.
 */
export default class CrystalSpores extends OngoingDamage {

  get radius(): string | null {
    return (/\b(\d+)-foot-radius cloud\b[^.]*\bextends out from\b/i).exec(this.text)?.[1] ?? null;
  }

  override get clearAutoEffects(): boolean {
    return false;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.split) return null;
    const radius = this.radius;
    return {
      primaryOnly: true,
      removeDamageParts: true,
      ...(radius
        ? {
          rangeSelf: true,
          overrideTemplate: true,
          data: {
            target: targetPatch({
              type: "creature",
              template: templatePatch({ type: "radius", size: radius, units: "ft" }),
            }),
          },
        }
        : {}),
    };
  }

}
