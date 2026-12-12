import DDBEnricherData from "../../data/DDBEnricherData";
import { feetRange, targetPatch } from "../../data/ActivityShapes";

/**
 * Chieftain's Command: one Giant the chieftain can see within 30 feet has Advantage on its next
 * attack roll, and the next attack roll against it has Disadvantage, both until the start of the
 * chieftain's next turn. Two effects, so each ends on its own roll with DAE or AC5e; without them
 * each lasts until it expires. Picking a Giant is by hand.
 */
export default class ChieftainsCommand extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      noTemplate: true,
      data: {
        range: feetRange(30),
        target: targetPatch({ override: true, type: "creature", count: "1", special: "One Giant the chieftain can see" }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const C = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Chieftain's Command: Advantage",
        options: { expiry: "sourceStart", description: "Advantage on the next attack roll." },
        daeSpecialDurations: ["1Attack"],
        changes: [C.ruleAdvantageChange("attack")],
        ac5eChanges: [C.ac5eChange("once; 1", 20, "flags.automated-conditions-5e.attack.advantage")],
      },
      {
        name: "Chieftain's Command: Protected",
        options: { expiry: "sourceStart", description: "The next attack roll against this creature has Disadvantage." },
        daeSpecialDurations: ["isAttacked"],
        midiChanges: [C.overrideChange("1", 20, "flags.midi-qol.grants.disadvantage.attack.all")],
        ac5eChanges: [C.ac5eChange("once", 20, "flags.automated-conditions-5e.grants.attack.disadvantage")],
      },
    ];
  }

}
