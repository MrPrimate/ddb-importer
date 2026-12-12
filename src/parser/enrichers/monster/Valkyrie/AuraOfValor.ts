import DDBEnricherData from "../../data/DDBEnricherData";
import { activityTemplate, selfRange, targetPatch } from "../../data/ActivityShapes";

/**
 * Aura of Valor: friendly creatures within 30 feet of the valkyrie have Advantage on weapon attack
 * rolls and ability checks. An emanation from the valkyrie's token gives allies inside it the
 * effect; only allies wielding weapons benefit, and the valkyrie's turn-start exclusions are by hand.
 */
export default class AuraOfValor extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Aura",
      activationType: "special",
      targetType: "ally",
      data: {
        range: selfRange(),
        target: targetPatch({
          override: true,
          type: "ally",
          template: activityTemplate({ count: "1", contiguous: false, type: "radius", size: "30", units: "ft" }),
        }),
        behaviors: [DDBEnricherData.BehaviorHelper.applyEffect({ effects: this.data.name })],
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const C = DDBEnricherData.ChangeHelper;
    return [
      {
        name: this.data.name,
        standalone: true,
        options: {
          description: "Advantage on weapon attack rolls and ability checks while wielding a weapon within 30 feet of the valkyrie.",
        },
        changes: [
          C.ruleAdvantageChange("attack", { conditions: [C.WEAPON_ATTACK_FILTER] }),
          C.ruleAdvantageChange("check"),
        ],
      },
    ];
  }

}
