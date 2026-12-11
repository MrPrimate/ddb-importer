import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemFeature, itemUses } from "./_ItemActivities";
import { rarityValue } from "./_RarityTier";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Time Splitter (Heliana's Guide to Monster Hunting: Part 1), every weapon record: 4 charges, 1d4 at
 * dawn (Rare 9, 1d6 + 3). Pause spends a charge as a Bonus Action. Time Dilation, once a dawn, is
 * haste on yourself without Concentration, for rounds the GM rolls in secret (1d3, Rare 1d4 + 1): the
 * formula in Time Dilation's condition (no roll button, as the result is the GM's) and a Hasted effect
 * with the spell's benefits. DDB's unsuffixed record reads as Uncommon.
 */
export default class TimeSplitter extends WeaponProperties {

  static DILATION = "Time Dilation";

  tier<T>(values: { uncommon: T; rare: T }): T {
    return rarityValue(this.recordName, values);
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Pause", {
        activationType: "bonus",
        condition: "Flip the axe anti-clockwise: until the end of your next turn, any creature or object that moves leaves a ghostly image of itself where it was when you flipped the axe, which you can target as if it were still in that space",
        charges: "1",
        duration: specialDuration("Until the end of your next turn"),
      }),
      itemFeature(TimeSplitter.DILATION, {
        activationType: "bonus",
        // no roll button: the GM rolls the rounds in secret, so the formula is only in the condition
        condition: `You cast haste on yourself (no Concentration). The GM rolls ${this.tier({ uncommon: "1d3", rare: "1d4 + 1" })} in secret for how many rounds it lasts, ending at the end of your turn`,
        period: "dawn",
        duration: specialDuration("The rolled number of rounds"),
        effects: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [{
      name: "Hasted",
      activityMatch: TimeSplitter.DILATION,
      options: {
        transfer: false,
        durationSeconds: null,
        expiry: null,
        description: "As the haste spell: +2 AC, Advantage on Dexterity saving throws, doubled speed and an additional action each turn. When it ends you can't move or take actions until after your next turn. Remove this effect after the rolled number of rounds.",
      },
      changes: [
        helper.signedAddChange("2", 20, "system.attributes.ac.bonus"),
        helper.movementMultiplierChange("2", 30),
        helper.advantageAbilitySaveChange("dex"),
      ],
    }];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, this.tier({ uncommon: "4", rare: "9" }), [{ period: "dawn", type: "formula", formula: this.tier({ uncommon: "1d4", rare: "1d6 + 3" }) }]);
  }

}
