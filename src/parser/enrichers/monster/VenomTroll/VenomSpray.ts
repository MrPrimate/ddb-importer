import DDBEnricherData from "../../data/DDBEnricherData";
import { damagePatch } from "../../data/ActivityShapes";

export default class VenomSpray extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      activationType: "action",
      data: {
        sort: 2,
        damage: damagePatch({
          parts: [
            DDBEnricherData.basicDamagePart({
              number: 4,
              denomination: 8,
              type: "poison",
            }),
          ],
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Cut Self",
          type: "damage",
        },
        overrides: {
          type: "damage",
          targetType: "self",
          activationType: "special",
          noeffect: true,
          // the description's 15-foot cube belongs to the poison spray, not the self-inflicted cut,
          // and the spray already spends the recharge use
          noTemplate: true,
          noConsumeTargets: true,
          data: {
            sort: 1,
            damage: damagePatch({
              parts: [
                DDBEnricherData.basicDamagePart({
                  number: 2,
                  denomination: 6,
                  type: "slashing",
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
        name: "Poisoned",
        statuses: ["Poisoned"],
        options: {
          durationSeconds: 60,
        },
        midiChanges: [
          DDBEnricherData.ChangeHelper.customChange(
            "turn=end, saveAbility=con, saveDC=@abilities.str.dc, label=Poisoned by Venom Spray",
            20,
            "flags.midi-qol.OverTime",
          ),
        ],
      },
    ];
  }

}
