import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { targetPatch, templatePatch } from "../../data/ActivityShapes";

/**
 * "When a hostile creature within 5 feet of the black gauntlet makes an attack roll or a saving
 * throw, it has disadvantage on the roll. Creatures that are immune to the frightened condition are
 * immune to this trait": an emanation on the gauntlet's token giving enemies inside it
 * Disadvantage on attack rolls and saving throws, its changes skipped on a creature immune to
 * Frightened.
 */
export default class AuraOfTerror extends _MonsterFeatureSupport {

  get radius(): string | null {
    return (/\bWhen a hostile creature within (\d+) feet of [\w ]+? makes an attack roll or a saving throw, it has disadvantage on the roll\b/i).exec(this.text)?.[1] ?? null;
  }

  get frightenedImmune(): boolean {
    return (/\bimmune to the frightened condition are immune to this trait\b/i).test(this.text);
  }

  override get type(): IDDBActivityType | null {
    return this.radius ? "utility" : null;
  }

  override get activity(): IDDBActivityData | null {
    const radius = this.radius;
    if (!radius) return null;
    return {
      name: "Aura",
      activationType: "special",
      targetType: "enemy",
      noConsumeTargets: true,
      data: {
        target: targetPatch({
          type: "enemy",
          template: templatePatch({ count: "1", contiguous: false, type: "radius", size: radius, units: "ft" }),
          override: true,
        }),
        behaviors: [
          _MonsterFeatureSupport.BehaviorHelper.applyEffect({ effects: this.key }),
        ],
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const radius = this.radius;
    if (!radius) return [];
    const C = _MonsterFeatureSupport.ChangeHelper;
    // rule changes test their conditions against the roller's roll data when the roll is made
    const conditions: IEffectChangeFilter | undefined = this.frightenedImmune
      ? { o: "NOR", v: [{ k: "traits.ci.value", o: "has", v: "frightened" }] }
      : undefined;
    return [
      {
        name: this.key,
        standalone: true,
        changes: [
          C.ruleDisadvantageChange("attack", { conditions }),
          C.ruleDisadvantageChange("save", { conditions }),
        ],
        options: {
          expiry: null,
          durationSeconds: null,
          description: `Disadvantage on attack rolls and saving throws while within ${radius} feet of the source${this.frightenedImmune ? ", unless immune to the Frightened condition" : ""}.`,
        },
      },
    ];
  }

}
