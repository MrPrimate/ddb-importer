import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemProperty, itemUses } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Nine Lives (Where Evil Lives): +1 and an extra 1d6 necrotic on a hit (DDB's). The sword holds up to
 * nine bloodstone charges and is found with 3, so a copy DDB reports nothing spent on has 9 with 6
 * spent. DDB sends the item no limited use (the parse read 3 regaining 1 at dawn from the text), but
 * dynamic sync still writes Foundry's spent count to DDB's charges, so a count DDB returns is used as
 * it is. A charge turns a failed save into a success for 2d6 necrotic to the wielder, which
 * can't be reduced; dealing damage to a Dragon regains a charge, once per dawn, which replaces the
 * parsed dawn recovery.
 */
export default class NineLives extends DDBEnricherData {

  static DRINK = "Drink Dragon Blood";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty("Bloodstone Save", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        condition: "When you fail a saving throw while holding the sword: succeed instead, and take this damage, which can't be reduced in any way",
        selfTarget: true,
        charges: "1",
        damageParts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 6, types: ["necrotic"] })],
        data: { duration: instantDuration() },
      }),
      itemFeature(NineLives.DRINK, {
        condition: "When you deal damage to a Dragon with the sword while it has fewer than 9 charges: it regains 1 charge",
        charges: "-min(1, @item.uses.spent)",
        period: "dawn",
      }),
    ];
  }

  override async cleanup(): Promise<void> {
    // a full sword regains nothing, so its once-per-dawn use is not spent either
    const activities = (this.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
    const drink = Object.values(activities).find((activity) => activity.name === NineLives.DRINK);
    for (const target of drink?.consumption?.targets ?? []) {
      if (target.type === "activityUses") target.value = "min(1, @item.uses.spent)";
    }
  }

  override get override(): IDDBOverrideData {
    const uses = itemUses(this, "9");
    const spent = Number(uses.uses?.spent ?? 0);
    return {
      ...uses,
      // found holding 3 of its 9 charges; a synced count already counts from 9
      uses: { ...uses.uses, spent: spent > 0 ? spent : 6 },
      retainActivityUseSpent: true,
    };
  }

}
