import DDBEnricherData from "../data/DDBEnricherData";
import { removeItemSpellCasts } from "./_ItemActivities";

/**
 * Potion of Heroism: 10 temporary hit points and the Bless bonus for 1 hour. The official item's
 * shape: one Drink applying Blessed, so the Bless cast DDB attaches as an item spell goes.
 */
export default class PotionOfHeroism extends DDBEnricherData {
  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Drink",
      targetType: "self",
      rangeSelf: true,
      addItemConsume: true,
      data: { healing: DDBEnricherData.basicDamagePart({ customFormula: "10", types: ["temphp"] }) },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Blessed",
        changes: [
          DDBEnricherData.ChangeHelper.unsignedAddChange("1d4", 20, "system.rolls.ability.save.bonus"),
          DDBEnricherData.ChangeHelper.unsignedAddChange("1d4", 20, "system.rolls.attack.mwak.bonus"),
          DDBEnricherData.ChangeHelper.unsignedAddChange("1d4", 20, "system.rolls.attack.msak.bonus"),
          DDBEnricherData.ChangeHelper.unsignedAddChange("1d4", 20, "system.rolls.attack.rwak.bonus"),
          DDBEnricherData.ChangeHelper.unsignedAddChange("1d4", 20, "system.rolls.attack.rsak.bonus"),
        ],
        options: {
          transfer: false,
          durationSeconds: 3600,
        },
      },
    ];
  }

  override async cleanup(): Promise<void> {
    removeItemSpellCasts(this);
  }

}
