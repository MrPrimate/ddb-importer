import DDBEnricherData from "../../data/DDBEnricherData";
import { activitySave, targetPatch, templatePatch } from "../../data/ActivityShapes";

export default class AugmentationCompoundsMaddeningFumes extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      targetType: "creature",
      data: {
        target: targetPatch({
          type: "enemy",
          template: templatePatch({ count: "1", contiguous: false, type: "radius", size: "30", units: "ft" }),
          override: true,
        }),
        save: activitySave({
          ability: ["wis"],
          dc: "8 + @abilities.con.mod + @prof",
        }),
        behaviors: [
          DDBEnricherData.BehaviorHelper.difficultTerrain(),
          DDBEnricherData.BehaviorHelper.activity({
            events: ["tokenTurnStart"],
            excludeSelf: true,
          }),
        ],
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Maddening Fumes: Aggression",
        // "until the start of its next turn" on the affected creature
        changes: [
          DDBEnricherData.ChangeHelper.ruleDisadvantageChange("attack"),
        ],
        options: {
          expiry: "targetStart",
          description: "Disadvantage on attack rolls against targets other than the barbarian until the start of its next turn (the exemption for attacks against the barbarian is manual).",
        },
      },
    ];
  }

}
