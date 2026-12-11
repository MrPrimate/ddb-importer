import DDBEnricherData from "../data/DDBEnricherData";
import SealOfDrakkenheim from "./_SealOfDrakkenheim";
import { itemActivity, itemUses } from "./_ItemActivities";
import { feetRange, specialDuration, targetPatch } from "../data/ActivityShapes";

/**
 * Lord Commander's Badge, a Seal of Drakkenheim (Dungeons of Drakkenheim): once per dawn (DDB's
 * item use) an action issues a command audible within 300 feet, giving up to 12 allies you can see
 * who hear it 20 temporary hit points and, while those last, Advantage on attack rolls and saving
 * throws (an effect removed by hand when they are gone). Crown Authority's rebuke comes from the
 * Seal base.
 */
export default class LordCommandersBadge extends SealOfDrakkenheim {

  static COMMAND = "Bellowing Command";

  override get sealActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity(LordCommandersBadge.COMMAND, DDBEnricherData.ACTIVITY_TYPES.HEAL, {
        noConsumeTargets: false,
        addItemConsume: true,
        itemConsumeValue: "1",
        noeffect: false,
        data: {
          healing: DDBEnricherData.basicDamagePart({ customFormula: "20", type: "temphp" }),
          duration: specialDuration("While the temporary hit points last"),
        },
      }, {
        activationOverride: { type: "action", value: 1, condition: "Allies you can see who can hear the command" },
        rangeOverride: feetRange("300"),
        targetOverride: targetPatch({
          type: "ally",
          count: "12",
          choice: true,
          template: {},
          override: true,
        }) as IDDBActivityBuild["targetOverride"],
      }),
    ];
  }

  override get sealEffects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Lord Commander's Command",
        activityMatch: LordCommandersBadge.COMMAND,
        changes: [helper.ruleAdvantageChange("attack"), helper.ruleAdvantageChange("save")],
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: null,
          description: "Advantage on attack rolls and saving throws while the 20 temporary hit points from the Lord Commander's command remain. Delete this effect when they are gone.",
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "dawn", type: "recoverAll" }]);
  }

}
