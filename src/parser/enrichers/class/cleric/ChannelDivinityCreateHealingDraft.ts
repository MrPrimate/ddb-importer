import DDBEnricherData from "../../data/DDBEnricherData";
import { bonusActivation } from "../../data/ActivityShapes";

export default class ChannelDivinityCreateHealingDraft extends DDBEnricherData {

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get addToDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.isAction) return [];
    return [
      {
        init: {
          name: "Drink Healing Draft",
          type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
        },
        build: {
          generateConsumption: false,
          generateActivation: true,
          generateHealing: true,
          generateTarget: true,
          activationOverride: bonusActivation(),
          healingPart: DDBEnricherData.basicDamagePart({
            customFormula: `2d6 + @classes.${this.classIdentifier("Cleric")}.levels`,
            types: ["healing"],
          }),
        },
      },
    ];
  }

}
