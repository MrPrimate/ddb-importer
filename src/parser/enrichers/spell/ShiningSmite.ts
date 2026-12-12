import DDBEnricherData from "../data/DDBEnricherData";
import { damagePatch } from "../data/ActivityShapes";

export default class ShiningSmite extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        damage: damagePatch({ critical: true }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        options: {
          durationSeconds: 60,
        },
        name: "Shedding Light",
        statuses: ["Marked"],
        changes: [
          DDBEnricherData.ChangeHelper.conditionImmunityChange("invisible"),
          DDBEnricherData.ChangeHelper.upgradeChange("5", 20, "token.light.bright"),
          DDBEnricherData.ChangeHelper.overrideChange("#ffffff", 20, "token.light.color"),
          DDBEnricherData.ChangeHelper.overrideChange("0.25", 20, "token.light.alpha"),
          DDBEnricherData.ChangeHelper.overrideChange("1", 20, "token.light.animation.intensity"),
          DDBEnricherData.ChangeHelper.overrideChange("pulse", 20, "token.light.animation.type"),
          DDBEnricherData.ChangeHelper.overrideChange("3", 20, "token.light.animation.speed"),
        ],
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange("1", 20, "flags.automated-conditions-5e.grants.attack.advantage"),
        ],
        midiChanges: [
          DDBEnricherData.ChangeHelper.unsignedAddChange("1", 20, "flags.midi-qol.grants.advantage.attack.all"),
        ],
      },
    ];
  }

}
