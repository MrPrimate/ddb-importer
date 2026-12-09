import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * "can also expend a spell slot to deal extra damage, dealing 2d8 bludgeoning damage for a 1st
 * level slot, plus an additional 1d8 for each level of the slot above 1st": the parser adds the
 * slot dice to every hit. The attack keeps its own damage, and a damage roll spends the slot,
 * scaling by one die per slot level above 1st.
 */
export default class BlackEarthRod extends _MonsterFeatureSupport {

  get slotDamage(): I5eDamagePart | null {
    const match = (/\bexpend a spell slot to deal extra damage, dealing (\d+)d(\d+) (\w+) damage for a 1st level slot, plus an additional 1d(\d+) for each level of the slot above 1st\b/i).exec(this.text);
    if (!match || match[2] !== match[4]) return null;
    const type = match[3].toLowerCase();
    if (!_MonsterFeatureSupport.allDamageTypes().includes(type)) return null;
    return _MonsterFeatureSupport.basicDamagePart({
      number: Number(match[1]),
      denomination: Number(match[2]),
      type,
      scalingMode: "whole",
      scalingNumber: 1,
    });
  }

  override get activity(): IDDBActivityData | null {
    return this.slotDamage ? { removeDamageParts: true } : null;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const part = this.slotDamage;
    if (!part) return [];
    const activity = this.extra("Spell Slot Damage", "ddbBlkEarthSlot1", "damage", {
      generateDamage: true,
      damageParts: [part],
      activationOverride: { type: "special", value: null, condition: "On a hit, expend a spell slot" },
    });
    activity.overrides = {
      noeffect: true,
      data: {
        consumption: {
          targets: [{ type: "spellSlots", value: "1", target: "1", scaling: { mode: "level", formula: "" } }],
          scaling: { allowed: true, max: "9" },
        },
      },
    };
    return [activity];
  }

}
