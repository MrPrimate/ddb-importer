import DDBEnricherData from "../data/DDBEnricherData";
import Generic from "./Generic";
import { rangePatch, targetPatch } from "../data/ActivityShapes";

/**
 * Dragonlance Knight of the Sword. Demoralizing Strike is DDB's save action (its DC uses the ability
 * this feat increased). A failed save frightens the target until the end of your next turn; the
 * description parser's Frightened would link to every activity on the action, so it is cleared and
 * rebuilt linked to the save alone (same name, so re-imports keep it). The successful save's
 * outcome, Disadvantage on the target's next attack roll before the end of its next turn (as Master
 * Cut's Head Strike: DAE and AC5e end it after the one attack), is its own free utility to use after
 * a save succeeds, so neither dnd5e's tray nor midi-qol applies it on a failure. Both are built on
 * DDB's action, which merges into the feat with its own activity's effect links.
 * Extends Generic so DDB's action-matched activities still build on the feat.
 */
export default class KnightOfTheSword extends Generic {

  static DEMORALIZING_STRIKE = "Knight of the Sword: Demoralizing Strike";

  static SAVED = "Demoralizing Strike: Saved";

  get isStrike(): boolean {
    return this.name === KnightOfTheSword.DEMORALIZING_STRIKE;
  }

  // Generic builds DDB's action-matched activities; the saved outcome adds to them
  override get addToDefaultAdditionalActivities(): boolean {
    return this.isStrike;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (!this.isStrike) return [];
    return [
      {
        init: {
          name: KnightOfTheSword.SAVED,
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          generateActivation: true,
          generateTarget: true,
          generateRange: true,
          activationOverride: {
            type: "special",
            value: null,
            condition: "The target succeeds on its Demoralizing Strike saving throw",
          },
          targetOverride: targetPatch({ type: "creature", count: "1" }),
          rangeOverride: rangePatch({ units: "ft", value: "5" }),
        },
        overrides: {
          noConsumeTargets: true,
          noTemplate: true,
        },
      },
    ];
  }

  override get clearAutoEffects(): boolean {
    return this.isStrike;
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.isStrike) return [];
    return [
      {
        name: "Status: Frightened",
        activityMatch: KnightOfTheSword.DEMORALIZING_STRIKE,
        statuses: ["Frightened"],
        options: {
          durationSeconds: null,
          expiry: "sourceEnd",
        },
      },
      {
        name: "Demoralized",
        activityMatch: KnightOfTheSword.SAVED,
        options: {
          expiry: "targetEnd",
          description: "Saved against Demoralizing Strike: Disadvantage on the next attack roll made before the end of its next turn. Without DAE or AC5e the effect lasts for every attack until then.",
        },
        daeSpecialDurations: ["1Attack"],
        changes: [
          DDBEnricherData.ChangeHelper.ruleDisadvantageChange("attack"),
        ],
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange("once; 1", 20, "flags.automated-conditions-5e.attack.disadvantage"),
        ],
      },
    ];
  }

}
