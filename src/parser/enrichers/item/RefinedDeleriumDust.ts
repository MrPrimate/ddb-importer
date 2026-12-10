import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Refined Delerium Dust (Dungeons of Drakkenheim): ingesting the pouch as an action gives Advantage
 * on spell attack rolls and saving throws against spells for 1 minute, and a level of
 * contamination (tracked by hand). DDB's effect gave the spell attack Advantage permanently on the
 * item; it is applied by the use instead. A save cannot see what forced it, so the save Advantage is
 * AC5e's `isSpell` condition, and the description elsewhere. DDB types it a wondrous item, so it
 * keeps one spent use.
 */
export default class RefinedDeleriumDust extends DDBEnricherData {

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Ingest",
      activationType: "action",
      activationCondition: "You also gain one level of contamination",
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      data: {
        duration: activityDuration({ units: "minute", value: "1" }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Refined Delerium Dust",
        changes: [
          DDBEnricherData.ChangeHelper.ruleAdvantageChange("attack", { conditions: [DDBEnricherData.ChangeHelper.SPELL_ATTACK_FILTER] }),
        ],
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange("isSpell", 20, "flags.automated-conditions-5e.save.advantage"),
        ],
        options: {
          transfer: false,
          durationSeconds: 60,
          description: "Advantage on spell attack rolls and on saving throws against spells for 1 minute.",
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1");
  }

}
