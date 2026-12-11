import DDBEnricherData from "../data/DDBEnricherData";
import { activitySave, rangePatch, targetPatch } from "../data/ActivityShapes";

export default class ZoneOfTruth extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        behaviors: [
          DDBEnricherData.BehaviorHelper.activity({
            events: ["tokenEnter", "tokenTurnStart"],
            activityName: "Ongoing Save",
            // only a creature passing into the zone counts, not the zone appearing on it
            enterOn: "movement",
          }),
        ],
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Ongoing Save",
          type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        },
        build: {
          generateActivation: true,
          generateConsumption: false,
          generateTarget: true,
          noSpellslot: true,
          generateSave: true,
          saveOverride: activitySave({
            ability: ["cha"],
            calculation: "spellcasting",
          }),
          activationOverride: {
            type: "special",
            condition: "Enters the area or starts its turn there",
          },
          targetOverride: targetPatch({
            type: "creature",
            count: "1",
            override: true,
          }),
        },
        overrides: {
          data: {
            range: rangePatch({ units: "spec", override: true }),
          },
        },
      },
    ];
  }

}
