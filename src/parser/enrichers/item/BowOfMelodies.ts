import DDBEnricherData from "../data/DDBEnricherData";
import { attackPatch, damagePatch } from "../data/ActivityShapes";

/**
 * Bow of Melodies (The Book of Many Things), the longbow and shortbow (the root, DDB's ammunition-typed
 * record, is left as parsed): before a ranged weapon attack, play one melody: Precision, +1 to the
 * attack if proficient in Performance or +2 with expertise (the skill's proficiency multiplier,
 * rounded down), or Reverberation, extra thunder damage equal to your Charisma modifier on a hit.
 */
export default class BowOfMelodies extends DDBEnricherData {

  get isWeapon(): boolean {
    return this.data.type === "weapon";
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (!this.isWeapon) return [];
    return [
      {
        duplicate: true,
        overrides: {
          name: "Melody of Precision",
          activationCondition: "Played as you set the arrow, before the attack roll (one melody per attack)",
          data: { attack: attackPatch({ bonus: "floor(@skills.prf.value)" }) },
        },
      },
      {
        duplicate: true,
        overrides: {
          name: "Melody of Reverberation",
          activationCondition: "Played as you set the arrow, before the attack roll (one melody per attack)",
          data: {
            damage: damagePatch({
              includeBase: true,
              parts: [DDBEnricherData.basicDamagePart({ customFormula: "@abilities.cha.mod", type: "thunder" })],
            }),
          },
        },
      },
    ];
  }

}
