import DDBEnricherData from "../data/DDBEnricherData";
import { effectDurationPatch } from "../data/ActivityShapes";

/**
 * Crusher. DDB ships the push and the critical as actions ("Crusher" and "Crusher: Critical" in
 * 2014, "Crusher: Push" and "Crusher: Enhanced Critical" in 2024), which become the feat's
 * activities; the Enhanced Critical effect links to the critical one. The 2014 push action shares
 * the feat's name and merges in with its own copy of the effect, so that copy is not built.
 */
export default class Crusher extends DDBEnricherData {

  // the feat's own activity would be an empty duplicate; the actions keep theirs
  override get type(): IDDBActivityType | null {
    return this.isAction ? null : DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get effects(): IDDBEffectHint[] {
    if (this.isAction) return [];
    return [
      {
        name: "Crushed: Enhanced Critical",
        options: {
          expiry: "sourceStart",
          description: "Attack rolls against the creature have advantage until the start of the origin's next turn",
        },
        activitiesMatch: ["Crusher: Critical", "Crusher: Enhanced Critical"],
        midiChanges: [
          DDBEnricherData.ChangeHelper.unsignedAddChange("1", 20, "flags.midi-qol.grants.advantage.attack.all"),
        ],
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange("1", 20, "flags.automated-conditions-5e.grants.attack.advantage"),
        ],
      },
      {
        midiOnly: true,
        options: {
          transfer: true,
          durationSeconds: undefined,
          expiry: null,
        },
        damageBonusMacroChanges: [
          { macroType: "feat", macroName: "crusher.js", document: this.data },
        ],
        data: {
          duration: effectDurationPatch({ value: null }),
        },
      },
    ];

  }

  override get itemMacro(): IDDBItemMacro {
    return {
      type: "feat",
      name: "crusher.js",
    };
  }

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

}
