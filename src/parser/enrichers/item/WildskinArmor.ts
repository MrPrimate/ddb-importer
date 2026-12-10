import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Wildskin Armor (The Griffon's Saddlebag: Book Two): hide armor for a druid. When you use Wild Shape
 * you can have it reinforce your new form, once per dawn (the text's use): while transformed your AC is
 * at least 14 + your Dexterity modifier (maximum 2), an AC floor kept with an upgrade so a higher AC
 * stands, even if the armor merges into the form. The form is a new actor that does not keep the
 * armor's effects, so the activity targets the form's token and the effect is applied from the card.
 */
export default class WildskinArmor extends DDBEnricherData {

  static NAME = "Reinforce Wild Shape";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: WildskinArmor.NAME,
      activationType: "special",
      activationCondition: "When you use Wild Shape while wearing the armor: after you transform, apply the effect from the chat card to your new form's token",
      addItemConsume: true,
      targetType: "creature",
      data: {
        range: { override: true, value: null, units: "spec", special: "Your Wild Shape form" },
        duration: specialDuration("Until your Wild Shape ends"),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "dawn", type: "recoverAll" }]);
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Wildskin Armor: Reinforced Form",
      activityMatch: WildskinArmor.NAME,
      changes: [
        DDBEnricherData.ChangeHelper.upgradeChange("14 + min(@abilities.dex.mod, 2)", 20, "system.attributes.ac.min"),
      ],
      options: {
        transfer: false,
        durationSeconds: null,
        expiry: null,
        description: "While transformed by Wild Shape, your AC is 14 + your Dexterity modifier (maximum 2), unless it is already higher.",
      },
    }];
  }

}
