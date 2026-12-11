import DDBEnricherData from "../data/DDBEnricherData";
import { targetPatch } from "../data/ActivityShapes";

/**
 * The touched creature's first attack while the spell lasts has advantage, and from the caster's
 * 5th, 11th and 17th levels it scores a Critical Hit on 19, 18 or 17 and higher. The caster's level
 * is not the target's, so there is one effect per tier (midi asks for one), each ended by DAE after
 * the attack, which also ends the spell.
 */
export default class StalkersEye extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        target: targetPatch({ type: "willing", count: "1", choice: false, special: "", override: true }),
        midiProperties: { chooseEffects: true },
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const tiers: { name: string; threshold: number | null; level: string }[] = [
      { name: "Advantage", threshold: null, level: "below 5th level" },
      { name: "Critical 19", threshold: 19, level: "of 5th level or higher" },
      { name: "Critical 18", threshold: 18, level: "of 11th level or higher" },
      { name: "Critical 17", threshold: 17, level: "of 17th level or higher" },
    ];
    return tiers.map((tier) => ({
      name: `Stalker's Eye: ${tier.name}`,
      daeSpecialDurations: ["1Attack"],
      options: {
        description: `Your first attack while this spell lasts has advantage${tier.threshold ? ` and scores a Critical Hit on a roll of ${tier.threshold} or higher` : ""} (a caster ${tier.level}). After that attack the spell ends.`,
      },
      changes: [
        DDBEnricherData.ChangeHelper.ruleAdvantageChange("attack"),
        ...(tier.threshold
          ? [
            DDBEnricherData.ChangeHelper.downgradeChange(`${tier.threshold}`, 20, "flags.dnd5e.weaponCriticalThreshold"),
            DDBEnricherData.ChangeHelper.downgradeChange(`${tier.threshold}`, 20, "flags.dnd5e.spellCriticalThreshold"),
          ]
          : []),
      ],
    }));
  }

}
