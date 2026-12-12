import _MonsterFeatureSupport from "./_MonsterFeatureSupport";
import { activityTarget, activityTemplate, selfRange } from "../../data/ActivityShapes";

/**
 * "Any non-gibberling that is within 30 feet of the gibberling and doesn't have the deafened
 * condition has disadvantage on Constitution saving throws to maintain concentration": an
 * emanation on the monster's token whose native behavior sets the concentration roll mode on the
 * enemies inside it (dnd5e rolls concentration apart from the Constitution save). A Deafened
 * creature is exempt through the change's status condition. The region picks enemies by token
 * disposition, so other gibberlings are spared and neutral creatures are by hand. The effect is
 * shared by every carrier of the name, so its description names no radius.
 */
export default class ConcentrationDisadvantageAura extends _MonsterFeatureSupport {

  get radius(): string | null {
    return (/\bwithin (\d+) feet of [^.]*\bhas disadvantage on Constitution saving throws (?:made )?to maintain concentration\b/i).exec(this.text)?.[1] ?? null;
  }

  get deafenedExempt(): boolean {
    return (/\bdoesn't have the deafened condition\b/i).test(this.text);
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
        range: selfRange(),
        target: activityTarget({ type: "enemy", template: activityTemplate({ count: "1", type: "radius", size: radius, units: "ft" }) }),
        behaviors: [_MonsterFeatureSupport.BehaviorHelper.applyEffect({ effects: this.key })],
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const radius = this.radius;
    if (!radius) return [];
    const C = _MonsterFeatureSupport.ChangeHelper;
    const change = C.concentrationRollModeChange(C.DISADVANTAGE);
    return [
      {
        name: this.key,
        standalone: true,
        changes: [
          this.deafenedExempt
            ? { ...change, conditions: C.conditions(C.notStatusFilter("deafened")) }
            : change,
        ],
        options: {
          expiry: null,
          durationSeconds: null,
          description: `Disadvantage on Constitution saving throws to maintain concentration while inside the source's aura${this.deafenedExempt ? ", unless Deafened" : ""}.`,
        },
      },
    ];
  }

}
