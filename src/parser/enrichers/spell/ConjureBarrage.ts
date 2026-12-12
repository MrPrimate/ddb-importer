import DDBEnricherData from "../data/DDBEnricherData";
import { damagePatch } from "../data/ActivityShapes";

/**
 * Conjure Barrage: the 2014 damage takes the type of the weapon or ammunition used as the component, which
 * DDB sends as an "additional" damage subtype dnd5e has no type for, so the part offers the three
 * weapon types to pick from when rolling. The 2024 spell deals Force damage, as DDB sends it.
 */
export default class ConjureBarrage extends DDBEnricherData {

  override get activity(): IDDBActivityData | null {
    if (!this.is2014) return null;
    return {
      data: {
        damage: damagePatch({
          parts: [
            DDBEnricherData.basicDamagePart({
              number: 3,
              denomination: 8,
              types: ["bludgeoning", "piercing", "slashing"],
              scalingMode: "none",
            }),
          ],
        }),
      },
    };
  }

}
