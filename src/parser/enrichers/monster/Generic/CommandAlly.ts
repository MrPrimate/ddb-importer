import { NUMBER_MATRIX } from "../../../../config/dictionary/generics/numbers";
import _MonsterFeatureSupport from "./_MonsterFeatureSupport";

/**
 * A monster commanding allies to strike ("targets one ally it can see within 30 feet of it ... the
 * target can make one weapon attack as a reaction and gains advantage on the attack roll", or
 * "targets up to two allies"): the chosen allies in range, given Advantage on that one attack.
 */
export default class CommandAlly extends _MonsterFeatureSupport {

  get selection(): { count: string; range: string } | null {
    if (!(/\bcan make one (?:melee )?(?:weapon )?attack (?:as a|using its) reaction(?:, if available,)? and (?:gains|has) advantage on the attack roll\b/i).test(this.text)) return null;
    const match = (/\btargets (?:(?:one|an?) ally|up to (\w+) allies)\b[\w ]*? within (\d+) feet\b/i).exec(this.text);
    if (!match) return null;
    const word = (match[1] ?? "one").toLowerCase();
    const count = (/^\d+$/).test(word) ? word : `${NUMBER_MATRIX.find((entry) => entry.natural === word)?.num ?? ""}`;
    return { count, range: match[2] };
  }

  override get activity(): IDDBActivityData | null {
    const selection = this.selection;
    if (!selection) return null;
    return {
      targetType: "ally",
      targetCount: selection.count,
      rangeValue: Number(selection.range),
      rangeType: "ft",
      overrideRange: true,
    };
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.selection) return [];
    const C = _MonsterFeatureSupport.ChangeHelper;
    return [
      {
        name: this.key,
        changes: [C.ruleAdvantageChange("attack")],
        ac5eChanges: [C.ac5eChange("once", 20, "flags.automated-conditions-5e.attack.advantage")],
        // midi-qol (reading DAE's 1Attack duration) and AC5e each end the effect after the one
        // attack; the reaction attack is made in the turn the command is given
        daeSpecialDurations: ["1Attack"],
        daeStackable: "noneName",
        options: {
          expiry: "turnEnd",
          description: "Advantage on the attack made as a reaction to the command.",
        },
      },
    ];
  }

}
