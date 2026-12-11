import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemFeature, setItemCastUses } from "./_ItemActivities";
import { instantDuration, rangePatch, targetPatch } from "../data/ActivityShapes";

/**
 * Wand of Whispers (The Griffon's Saddlebag: Book One): 7 charges, 1d6 + 1 back at dusk (DDB's). Its
 * harmless candle flame sheds Bright Light in a 5-foot radius and Dim Light for 5 feet more (a light
 * effect to disable when you put it out as a Bonus Action, in place of DDB's utility). It casts message
 * at will (DDB's cast spent a charge) and sending for 3 charges (DDB's), and when you cast a level 0 to 5
 * spell it can spend 1 charge per slot level to ignore the spell's Verbal components (Silent Casting).
 * Expending the last charge calls for a d20, a 1 making it a nonmagical candle (Last Charge).
 */
export default class WandOfWhispers extends DDBEnricherData {

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity("Silent Casting", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        noConsumeTargets: false,
        addItemConsume: true,
        itemConsumeValue: "1",
        addScalingMode: "amount",
        addScalingFormula: "1",
        addConsumptionScalingMax: "5",
        data: { duration: instantDuration() } as Partial<I5eActivity>,
      }, {
        activationOverride: {
          type: "special",
          value: null,
          condition: "You cast a level 1 to 5 spell while holding the wand: ignore its Verbal components for 1 charge per slot level (scale to the slot level). A cantrip costs no charge: don't use this for one",
        },
        rangeOverride: rangePatch({ units: "self" }),
        targetOverride: targetPatch({
          type: "self",
          count: "",
          choice: false,
          template: { type: "" },
        }) as IDDBActivityBuild["targetOverride"],
      }),
      itemFeature("Last Charge", {
        condition: "You expend the wand's last charge: on a 1, the flame burns out and the wand becomes a nonmagical candle and candlestick",
        roll: { formula: "1d20", name: "Last Charge" },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [{
      name: "Wand of Whispers: Candle Flame",
      options: {
        transfer: true,
        durationSeconds: null,
        expiry: null,
        description: "The wand's harmless flame sheds Bright Light in a 5-foot radius and Dim Light for an additional 5 feet. Disable this while the flame is extinguished. Foundry suppresses this while the wand is unattuned; light the token by hand then.",
      },
      tokenChanges: [
        helper.upgradeChange(5, 20, "token.light.bright"),
        helper.upgradeChange(10, 20, "token.light.dim"),
      ],
    }];
  }

  override async cleanup(): Promise<void> {
    setItemCastUses(this.data, { unlimited: ["Message"] });
  }

}
