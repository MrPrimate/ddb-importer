import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, optinSkillAdvantage } from "./_ItemActivities";
import { activityDuration, damagePatch, instantDuration } from "../data/ActivityShapes";

/**
 * Sands of War (Where Evil Lives): a sand table that a command phrase turns into an hourglass and
 * back. Touching the table gives Advantage on History checks to recall military lore and on
 * Intimidation checks (AC5e opt-ins); carrying the hourglass gives fire resistance (an effect the
 * command phrase applies). Flipping it adds a d4 to attack rolls and saving throws for 10 minutes,
 * once per dawn. Smashing it is the parsed save (half damage on a success; the parse had none).
 */
export default class SandsOfWar extends DDBEnricherData {

  static PHRASE = "Speak the Command Phrase";

  static INSIGHT = "Tactical Insight";

  override get activity(): IDDBActivityData {
    return {
      name: "Smash the Hourglass",
      activationType: "action",
      activationCondition: "Smash the hourglass on a solid surface: it is destroyed (delete it by hand) and explodes in a 30-foot-radius sphere centered on it",
      overrideActivation: true,
      rangeSelf: true,
      data: {
        damage: damagePatch({ onSave: "half" }),
        duration: instantDuration(),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(SandsOfWar.PHRASE, {
        activationType: "action",
        condition: "Speak \"Prepare for war\" in Infernal: the table becomes a half-pound hourglass, or the hourglass becomes the table again if it has room to expand (delete the Hourglass effect)",
        effects: true,
      }),
      itemFeature(SandsOfWar.INSIGHT, {
        activationType: "bonus",
        condition: "While holding the hourglass: flip it",
        period: "dawn",
        duration: activityDuration({ units: "minute", value: "10" }),
        effects: true,
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Sands of War: Hourglass",
        activityMatch: SandsOfWar.PHRASE,
        options: { transfer: false, durationSeconds: null, expiry: null, description: "The table is an hourglass: while you carry it you have resistance to fire damage. Delete this effect when it becomes a table again." },
        changes: [helper.damageResistanceChange("fire")],
      },
      {
        name: "Sands of War: Tactical Insight",
        activityMatch: SandsOfWar.INSIGHT,
        options: { transfer: false, durationSeconds: 600, description: "Add a d4 to your attack rolls and saving throws." },
        changes: [
          helper.ruleBonusChange("attack", "1d4"),
          helper.ruleBonusChange("save", "1d4"),
        ],
      },
      ...optinSkillAdvantage(
        "Sands of War: Military Lore",
        "his",
        "History check made to recall military lore while touching the table",
        "Advantage on Intelligence (History) checks made to recall military lore while you touch the table.",
      ),
      ...optinSkillAdvantage(
        "Sands of War: Intimidation",
        "itm",
        "Intimidation check made while touching the table",
        "Advantage on Charisma (Intimidation) checks while you touch the table.",
      ),
    ];
  }

}
