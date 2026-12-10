import DDBEnricherData from "../../data/DDBEnricherData";
import { rangePatch } from "../../data/ActivityShapes";

export default class NaturalRecovery extends DDBEnricherData {
  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    const uses = this._getUsesWithSpent({
      type: "class",
      name: "Natural Recovery: Cast Circle Spell",
      max: "1",
      period: "lr",
    });

    return {
      type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
      name: "Cast Circle Spell",
      addActivityConsume: true,
      data: {
        uses,
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Recover Spell Slots",
          type: DDBEnricherData.ACTIVITY_TYPES.DDBMACRO,
        },
        build: {
          generateActivation: true,
          generateConsumption: true,
          generateRange: true,
          generateTarget: true,
          generateUses: true,
          generateDDBMacro: true,
          // listed on the Short Rest chat card, as the slots are chosen when the rest ends
          activationOverride: { type: "shortRest", value: null, condition: "" },
          usesOverride: this._getUsesWithSpent({
            type: "class",
            name: "Natural Recovery: Recover Spell Slots",
            max: "1",
            period: "lr",
          }),
          targetOverride: {
            affects: {
              type: "self",
            },
          },
          rangeOverride: rangePatch({ units: "self" }),
          consumptionOverride: {
            targets: [
              {
                type: "activityUses",
                target: "",
                value: "1",
                scaling: { mode: "", formula: "" },
              },
            ],
            scaling: { allowed: false, max: "" },
          },
          ddbMacroOverride: {
            name: "Natural Recovery",
            function: "ddb.feat.naturalRecovery",
            visible: false,
            parameters: "",
          },
        },
      },
    ];
  }
}
