import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, setItemCastDetails } from "./_ItemActivities";
import { recordRarity } from "./_RarityTier";
import { actionActivation, activityDuration, durationPatch } from "../data/ActivityShapes";

/**
 * Shifter's Shine (The Griffon's Saddlebag: Book Two), a common or uncommon potion: drinking it makes
 * you glamorous for 1 hour, and once in that time you can take a 10 on the d20 of a Charisma check
 * (Drink). The uncommon one also gives you alter self for 1 hour without concentration; its cast
 * spends the potion, so Drink spends nothing there. DDB's unsuffixed record carries both.
 */
export default class ShiftersShine extends DDBEnricherData {

  static DRINK = "Drink";

  get hasAlterSelf(): boolean {
    return recordRarity(this.ddbName) !== "common";
  }

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(ShiftersShine.DRINK, {
        // with alter self, the action is the cast's; Drink is the same drink's glamour
        activationType: this.hasAlterSelf ? "special" : "action",
        condition: this.hasAlterSelf
          ? "Part of the same drink as the alter self cast: use this first, then the alter self cast, which spends the potion"
          : "",
        ...(this.hasAlterSelf ? {} : { charges: "1" }),
        duration: activityDuration({ units: "hour", value: "1" }),
        effects: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Shifter's Shine",
        activityMatch: ShiftersShine.DRINK,
        options: {
          transfer: false,
          durationSeconds: 3600,
          description: "Your face is distinctly more attractive and exudes a weak aura of enchantment magic. Once while this lasts, when you make a Charisma check you can forgo rolling the d20 and treat it as a 10. The alcohol affects you twice as much as a nonmagical drink.",
        },
      },
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      "Alter Self": {
        activation: actionActivation("Drink the potion: the effect ends after 1 hour or when you end it as a bonus action"),
        duration: durationPatch({ units: "hour", value: "1" }),
        ignoreProperties: ["concentration"],
      },
    });
  }

}
