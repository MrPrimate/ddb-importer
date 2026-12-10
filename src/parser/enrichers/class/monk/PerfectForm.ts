import DDBEnricherData from "../../data/DDBEnricherData";
import type DDBClassFeatureEnricher from "../../DDBClassFeatureEnricher";
import { durationPatch } from "../../data/ActivityShapes";

export default class PerfectForm extends DDBEnricherData<DDBClassFeatureEnricher> {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "self",
      activationType: "special",
      activationCondition: "You assume your Martial Form",
      addItemConsume: true,
      itemConsumeValue: "3",
      itemConsumeTargetName: this.ddbEnricher.isClass2014("Monk") ? "Ki" : "Monk's Focus",
      data: {
        duration: durationPatch({ units: "minute", value: "10" }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Perfect Form",
        ignoreTransfer: true,
        options: {
          transfer: true,
          disabled: true,
          durationSeconds: 600,
          description: "Mercurial Strikes: Advantage on Unarmed Strikes granted by Flurry of Blows. Regeneration: at the start of your turn, roll one Martial Arts die and regain that many Hit Points. Unbreakable Body: +2 bonus to Armor Class.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.unsignedAddChange("2", 20, "system.attributes.ac.bonus"),
        ],
      },
    ];
  }

}
