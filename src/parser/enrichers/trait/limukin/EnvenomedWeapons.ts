import DDBEnricherData from "../../data/DDBEnricherData";
import { activitySave, damagePatch } from "../../data/ActivityShapes";

export default class EnvenomedWeapons extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Envenomed Weapon",
      targetType: "creature",
      activationType: "action",
      activationCondition: "Coat a weapon or up to 5 pieces of ammunition; venom lasts 1 minute",
      data: {
        save: activitySave({
          ability: ["con"],
          dc: "10 + @prof",
        }),
        damage: damagePatch({
          parts: [
            DDBEnricherData.basicDamagePart({
              // 2d4, 3d4 from level 5
              // a roll formula has no ternary: the third die arrives at level 5
              customFormula: "(2 + min(1, floor(@details.level / 5)))d4",
              types: ["poison"],
            }),
          ],
        }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Poisoned",
        statuses: ["Poisoned"],
        options: {
          durationSeconds: 60,
        },
      },
    ];
  }

}
