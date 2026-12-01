import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemFeature } from "./_ItemActivities";

/**
 * Acheron Blade (Explorer's Guide to Wildemount), one record per sword: +1 (DDB's modifiers) and
 * immunity to effects that turn undead while carried (by hand). Dark Blessing gives the wielder
 * 1d4 + 4 temporary hit points as an action, and Disheartening Strike gives a creature it hits
 * Disadvantage on its next saving throw before the end of the wielder's next turn; each once per
 * dusk from its own use, so the item keeps none.
 */
export default class AcheronBlade extends DDBEnricherData {

  static BLESSING = "Dark Blessing";

  static STRIKE = "Disheartening Strike";

  override get activity(): IDDBActivityData {
    return {
      primaryOnly: true,
      data: {
        duration: { value: "", units: "inst", special: "", override: true },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity(AcheronBlade.BLESSING, DDBEnricherData.ACTIVITY_TYPES.HEAL, {
        addActivityConsume: true,
        data: {
          uses: { spent: 0, max: "1", recovery: [{ period: "dusk", type: "recoverAll", formula: "" }] },
          healing: DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, bonus: "4", type: "temphp" }),
          duration: { value: "", units: "inst", special: "", override: true },
        },
      }, {
        activationOverride: { type: "action", value: 1, condition: "While holding the sword" },
      }),
      itemFeature(AcheronBlade.STRIKE, {
        condition: "When you hit a creature with an attack using this weapon; a creature immune to the frightened condition ignores it",
        period: "dusk",
        targetCreature: true,
        range: { value: "5", units: "ft" },
        effects: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Disheartening Strike",
        activityMatch: AcheronBlade.STRIKE,
        changes: [
          DDBEnricherData.ChangeHelper.ruleDisadvantageChange("save"),
        ],
        daeSpecialDurations: ["isSave"],
        options: {
          transfer: false,
          expiry: "sourceEnd",
          description: "Disadvantage on the next saving throw you make before the end of the sword wielder's next turn.",
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      retainActivityUseSpent: true,
      uses: { spent: 0, max: "", recovery: [] },
    };
  }

}
