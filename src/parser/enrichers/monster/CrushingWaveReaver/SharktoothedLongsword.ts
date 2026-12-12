import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { damagePatch } from "../../data/ActivityShapes";

/**
 * "Against a target wearing no armor, the reaver deals an extra die of damage with this sword":
 * copies of the one- and two-handed attacks with one more weapon die, for an unarmored target.
 */
export default class SharktoothedLongsword extends _MonsterFeatureSupport {

  get modes(): { name: string; part: I5eDamagePart }[] {
    if (!(/\bAgainst a target wearing no armor, the \w+ deals an extra die of damage\b/i).test(this.text)) return [];
    const hit = this.text.split(/\bAgainst a target wearing no armor\b/i)[0];
    const [one, two] = this.damageTokens(hit);
    if (!one) return [];
    // the two-handed roll shares the hit's modifier (its @mod part), with its own die size
    const extraDie = (denomination: number | null | undefined) => {
      const part = foundry.utils.deepClone(one.part);
      part.number = (part.number ?? 0) + 1;
      if (denomination) part.denomination = denomination;
      return part;
    };
    return [
      { name: "No Armor", part: extraDie(one.part.denomination) },
      ...(two && (/\bif used with two hands\b/i).test(hit) ? [{ name: "No Armor, Two Hands", part: extraDie(two.part.denomination) }] : []),
    ].filter((mode) => (mode.part.number ?? 0) > 1);
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return this.modes.map(({ name, part }) => ({
      duplicate: true,
      overrides: {
        name,
        activationCondition: name === "No Armor" ? "The target wears no armor" : "The target wears no armor, wielded with two hands",
        data: { damage: damagePatch({ includeBase: false, parts: [part] }) },
      },
    }));
  }

}
