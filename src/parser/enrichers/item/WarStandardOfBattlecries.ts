import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemFeature } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * War Standard of Battlecries (The Griffon's Saddlebag: Book One): a Magic action extends it to 10 feet,
 * held aloft or planted (Raise the Standard), and while extended you and allies within 15 feet of it at
 * the start of combat gain +3 to Initiative (Battlecry: an effect for the 15-foot Emanation, applied before
 * Initiative is rolled, in place of DDB's always-on bonus). 4 charges, 1d4 back at dawn (DDB's): within 15
 * feet of it, spend a charge and shout "Charge!" to Dash as a Bonus Action, and your allies within 15 feet
 * of it can Dash as a Bonus Action on their next turn (Charge!).
 */
export default class WarStandardOfBattlecries extends DDBEnricherData {

  static RAISE = "Raise the Standard";

  static BATTLECRY = "Battlecry";

  static CHARGE = "Charge!";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const emanation = {
      override: true,
      affects: { count: "", type: "ally", choice: false, special: "You and your allies within 15 feet of the standard" },
      template: { count: "", contiguous: false, type: "radius", size: "15", width: "", height: "", units: "ft" },
    } as IDDBActivityBuild["targetOverride"];
    return [
      itemActivity(WarStandardOfBattlecries.RAISE, DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        data: { duration: { value: "", units: "spec", special: "While the standard is extended", override: true } } as Partial<I5eActivity>,
      }, {
        activationOverride: {
          type: "action",
          value: 1,
          condition: "Extend the standard to its full height, holding it aloft in one hand or planting it upright in an unoccupied space; retrieve a planted standard by entering its space (no action required)",
        },
        rangeOverride: { override: true, value: null, units: "self", special: "" },
      }),
      // a combatEnd effect applied out of combat expires on the next time advance: apply it before Initiative is rolled
      itemActivity(WarStandardOfBattlecries.BATTLECRY, DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        noeffect: false,
        noTemplate: false,
        data: { duration: { value: "", units: "spec", special: "Until the end of combat", override: true } } as Partial<I5eActivity>,
      }, {
        activationOverride: {
          type: "special",
          value: null,
          condition: "At the start of combat while the standard is extended: after the combatants are in the tracker and before they roll Initiative, apply to you and your allies within 15 feet of the standard",
        },
        rangeOverride: { override: true, value: null, units: "self", special: "" },
        targetOverride: emanation,
      }),
      itemActivity(WarStandardOfBattlecries.CHARGE, DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        noeffect: false,
        noTemplate: false,
        noConsumeTargets: false,
        addItemConsume: true,
        itemConsumeValue: "1",
        data: { duration: instantDuration() } as Partial<I5eActivity>,
      }, {
        activationOverride: {
          type: "bonus",
          value: 1,
          condition: "Within 15 feet of the extended standard, shout the command word: take the Dash action. Allies within 15 feet of the standard can Dash as a Bonus Action on their next turn",
        },
        rangeOverride: { override: true, value: null, units: "self", special: "" },
        targetOverride: { ...emanation, affects: { count: "", type: "ally", choice: false, special: "Your allies within 15 feet of the standard" } } as IDDBActivityBuild["targetOverride"],
      }),
      itemFeature("Change the Emblem", {
        activationType: "hour",
        condition: "Change the emblem depicted on the standard, which can be done during a Short Rest",
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "War Standard of Battlecries: Battlecry",
        activityMatch: WarStandardOfBattlecries.BATTLECRY,
        changes: [helper.unsignedAddChange("3", 20, "system.attributes.init.roll.bonus")],
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: "combatEnd",
          description: "Within 15 feet of the extended war standard at the start of combat: +3 bonus to Initiative.",
        },
      },
      {
        name: "War Standard of Battlecries: Charge!",
        activityMatch: WarStandardOfBattlecries.CHARGE,
        options: {
          transfer: false,
          expiry: "targetEnd",
          description: "You can take the Dash action as a Bonus Action on your next turn.",
        },
      },
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

}
