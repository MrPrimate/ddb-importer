import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { activityDuration, feetRange, limitedUses } from "../data/ActivityShapes";

/**
 * Dimensional Loop (Acquisitions Incorporated, a component of the Orrery of the Wanderer): +1 to
 * Strength saving throws and darkvision 60 feet, or 30 more (DDB's modifiers). Dimensional Cloak
 * and Fold Space are each once per dawn, so each has its own use and the item keeps none.
 * Dimensional Cloak: a bonus action, 1 minute of Advantage on Stealth checks to hide (an AC5e
 * opt-in, outright without AC5e) and Disadvantage on attack rolls against you (AC5e and
 * midi-qol). Fold Space: a space within 60 feet counts as within 5 feet until the end of your turn.
 */
export default class DimensionalLoop extends DDBEnricherData {

  static CLOAK = "Dimensional Cloak";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(DimensionalLoop.CLOAK, {
        activationType: "bonus",
        period: "dawn",
        effects: true,
        duration: activityDuration({ units: "minute", value: "1" }),
      }),
      itemFeature("Fold Space", {
        period: "dawn",
        range: feetRange("60"),
        condition: "A space you can see within 60 feet counts as within 5 feet of you until the end of your turn: move there without opportunity attacks, or interact and make melee attacks into it",
        duration: activityDuration({ units: "turn" }),
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const options = {
      transfer: false,
      durationSeconds: 60,
      description: "Out of phase for 1 minute: Advantage on Dexterity (Stealth) checks to hide, and attack rolls against you have Disadvantage.",
    };
    const grants = [helper.unsignedAddChange("1", 20, "flags.midi-qol.grants.disadvantage.attack.all")];
    return [
      {
        name: DimensionalLoop.CLOAK,
        activityMatch: DimensionalLoop.CLOAK,
        ac5eOnly: true,
        midiChanges: grants,
        ac5eChanges: [
          helper.ac5eChange("1", 20, "flags.automated-conditions-5e.grants.attack.disadvantage"),
          helper.ac5eChange(`optin; skill.ste; name=${DimensionalLoop.CLOAK}; description=A Stealth check to hide`, 20, "flags.automated-conditions-5e.skill.advantage"),
        ],
        options,
      },
      // without AC5e the Stealth Advantage applies outright for the minute (most Stealth checks then are to hide)
      {
        name: DimensionalLoop.CLOAK,
        activityMatch: DimensionalLoop.CLOAK,
        ac5eNever: true,
        midiChanges: grants,
        changes: [helper.skillRollModeChange("ste", helper.ADVANTAGE)],
        options,
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true, uses: limitedUses({ max: "" }) };
  }

}
