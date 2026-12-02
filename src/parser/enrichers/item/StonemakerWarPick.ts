import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast, itemProperty, moveItemUseToCast, setItemCastUses, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Stonemaker War Pick (The Book of Many Things): +1 (DDB's). Meld into stone from it once per dawn (the
 * cast's own use). Petrification: it starts with 1d6 + 1 charges that never return; when you score a
 * critical hit against a creature with fewer than 100 hit points, spend one: the parsed DC 15
 * Constitution save or petrified for 8 hours. The charges are not tracked (they are not the dawn use,
 * which the parse spent on the save); the condition says to count them.
 */
export default class StonemakerWarPick extends DDBEnricherData {

  static SPELL = "Meld into Stone";

  override get activity(): IDDBActivityData {
    return { data: { duration: { value: "", units: "inst", special: "", override: true } } };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty("Petrification", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        condition: "When you score a critical hit against a creature with fewer than 100 hit points: spend one of the pick's 1d6 + 1 petrification charges (count them by hand; none return)",
        save: { ability: ["con"], formula: "15" },
        data: { duration: { value: "8", units: "hour", special: "", override: true } as I5eActivity["duration"] },
      }),
      ...(shippedItemSpellNames(this).includes(StonemakerWarPick.SPELL) ? [] : [itemCast(StonemakerWarPick.SPELL, { perPeriod: "dawn" })]),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Stonemaker: Petrified",
      activityMatch: "Petrification",
      statuses: ["Petrified"],
      options: { transfer: false, durationSeconds: 28800, description: "Petrified for 8 hours." },
    }];
  }

  /**
   * Meld into stone, built or shipped, once per dawn on the cast's own use: the item-spell path
   * moves a once-per-dawn item use onto a shipped cast, leaving no item use to spend.
   */
  override async cleanup(): Promise<void> {
    setItemCastUses(this.data, { limited: [StonemakerWarPick.SPELL] });
    moveItemUseToCast(this, StonemakerWarPick.SPELL);
  }

  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true };
  }

}
