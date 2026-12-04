import DDBEnricherData from "../data/DDBEnricherData";
import { freeActivityWhenCast, itemCastSpellName, itemUses, setItemCastCharges } from "./_ItemActivities";

/**
 * Badge of the Wayfarer (The Griffon's Saddlebag: Book Two): reciting its command phrase over 1
 * minute casts plane shift to the Wayfarer's Respite only, and a second casting returns you early
 * (you return anyway after 24 hours). After you return, it can't be used for 7 days. That is one item
 * use with no recovery, kept across re-imports, spent by the plane shift cast or, without one, by the
 * recital: the early return and the 7-day wait are by hand.
 */
export default class BadgeOfTheWayfarer extends DDBEnricherData {

  static SPELL = "Plane Shift";

  static CONDITION = "To the Wayfarer's Respite only; casting it there returns you early (restore the use by hand). After you return, restore the use once 7 days have passed";

  override get activity(): IDDBActivityData {
    return {
      name: "Recite the Command Phrase",
      activationType: "minute",
      activationValue: 1,
      activationCondition: BadgeOfTheWayfarer.CONDITION,
      overrideActivation: true,
      addItemConsume: true,
      primaryOnly: true,
    };
  }

  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, [{ spell: BadgeOfTheWayfarer.SPELL, charges: 1 }]);
    for (const activity of Object.values(this.data.system?.activities ?? {}) as I5eActivity[]) {
      if (activity.type !== "cast" || itemCastSpellName(activity) !== BadgeOfTheWayfarer.SPELL) continue;
      activity.activation = { type: "minute", value: 1, condition: BadgeOfTheWayfarer.CONDITION, override: true } as I5eActivity["activation"];
    }
    // the cast spends the use; the recital then only describes it
    freeActivityWhenCast(this.data, "Recite the Command Phrase", BadgeOfTheWayfarer.SPELL);
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1");
  }

}
