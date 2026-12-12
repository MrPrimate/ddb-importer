// import { utils } from "../../../../lib/_module";
import DDBEnricherData from "../../data/DDBEnricherData";
import { damagePatch } from "../../data/ActivityShapes";

export default class BeastsStrike extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        damage: damagePatch({ includeBase: true, parts: [] }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        duplicate: true,
        overrides: {
          name: "Charge",
          data: {
            damage: damagePatch({
              includeBase: true,
              parts: [
                DDBEnricherData.basicDamagePart({
                  bonus: "1d6",
                }),
              ],
            }),
          },
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Prone",
        activityMatch: "Charge",
        statuses: ["prone"],
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      data: {
        "system.damage.base": {
          types: ["bludgeoning", "piercing", "slashing"],
          bonus: "",
        },
      },
    };
  }

}
