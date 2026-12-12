import DDBEnricherData from "../../data/DDBEnricherData";
import _MonsterTemporaryHP from "../Generic/_MonsterTemporaryHP";
import { activityDuration, targetPatch } from "../../data/ActivityShapes";

/**
 * Bloody Inspiration: one ally within 30 feet gains 5 temporary hp ("hp", which the shared
 * temporary hit point wording does not read) and, for a minute, resistance to bludgeoning, piercing
 * and slashing damage, vulnerability to psychic damage, and reckless attacks: Advantage on its
 * attack rolls, and attack rolls against it have Advantage (AC5e).
 */
export default class BloodyInspiration extends _MonsterTemporaryHP {

  override get healing(): I5eDamagePart | null {
    const m = this.text.match(/gain (\d+) temporary (?:hp|hit points)\b/i);
    return m ? this.damage(m[1], "temphp") : null;
  }

  override get activity(): IDDBActivityData | null {
    const activity = super.activity;
    if (!activity) return null;
    return {
      ...activity,
      data: {
        ...activity.data,
        target: targetPatch({ type: "ally", count: "1" }),
        duration: activityDuration({ value: "1", units: "minute" }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.healing) return [];
    const C = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Bloody Inspiration",
        activityMatch: "Temporary Hit Points",
        options: {
          durationSeconds: 60,
          description: "Resistance to Bludgeoning, Piercing and Slashing damage, Vulnerability to Psychic damage. Its attacks are reckless: Advantage on its attack rolls, and attack rolls against it have Advantage.",
        },
        changes: [
          C.damageResistanceChange("bludgeoning"),
          C.damageResistanceChange("piercing"),
          C.damageResistanceChange("slashing"),
          C.damageVulnerabilityChange("psychic"),
          C.ruleAdvantageChange("attack"),
        ],
        ac5eChanges: [
          C.ac5eChange("1", 20, "flags.automated-conditions-5e.grants.attack.advantage"),
        ],
      },
    ];
  }

}
