import DDBEnricherData from "../data/DDBEnricherData";
import { attackPatch, damagePatch, feetRange, instantDuration, limitedUses } from "../data/ActivityShapes";

/**
 * Blessed Stake (Grim Hollow): a melee attack with Strength as an Attack action, 1d4 Piercing
 * damage (the parse made it a damage roll with no attack). A hit on a Stunned or Incapacitated
 * Vampire kills it, as the condition says. The stake is not spent.
 */
export default class BlessedStake extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.ATTACK;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Stake",
      noConsumeTargets: true,
      targetType: "creature",
      activationType: "action",
      activationCondition: "Attack action, using Strength (no Proficiency Bonus unless you have Tavern Brawler: the stake is not a listed weapon). A hit on a Stunned or Incapacitated Vampire kills it (CR 10 or lower crumbles to dust at once)",
      data: {
        range: feetRange("5"),
        attack: attackPatch({ ability: "str", type: "melee", classification: "weapon" }),
        damage: damagePatch({ includeBase: false, parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, types: ["piercing"] })] }),
        duration: instantDuration(),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return { data: { system: { uses: limitedUses({ max: "" }) } } };
  }

}
