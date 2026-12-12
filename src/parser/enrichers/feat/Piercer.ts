import DDBEnricherData from "../data/DDBEnricherData";
import { effectDurationPatch } from "../data/ActivityShapes";

/**
 * Piercer. With midi, the macro handles both the once per turn damage die reroll and the
 * critical's extra die. Without midi, the critical's one extra damage die on piercing damage is
 * AC5e's `extraDice` on crits (`midiNever`, so the two never stack): `criticalStatic` keeps the
 * added die from being doubled again, and `addTo=base,types(piercing)` puts the one die on the base
 * damage part when it is piercing (a type filter alone adds a die to every piercing part). AC5e
 * has no way to pick one dice term, so a base part with several dice terms (a custom formula such
 * as `1d8 + 2d6`) gains one die per term; weapon base damage is one term.
 */
export default class Piercer extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  // get activity(): IDDBActivityData {
  //   return {
  //     noeffect: true,
  //   };
  // }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Piercer: Critical Hit",
        ac5eOnly: true,
        midiNever: true,
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "Roll one additional damage die for the extra piercing damage of a critical hit.",
        },
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(
            "criticalStatic; bonus=1; addTo=base,types(piercing); isCritical",
            20,
            "flags.automated-conditions-5e.damage.extraDice",
          ),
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
          { macroType: "feat", macroName: "piercer.js", document: this.data },
        ],
        onUseMacroChanges: [
          { macroPass: "postDamageRoll", macroType: "feat", macroName: "piercer.js", document: this.data },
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
      name: "piercer.js",
    };
  }

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

}
