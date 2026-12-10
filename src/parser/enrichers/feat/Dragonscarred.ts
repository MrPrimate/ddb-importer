import DDBEnricherData from "../data/DDBEnricherData";
import { rangePatch } from "../data/ActivityShapes";

export default class Dragonscarred extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      type: DDBEnricherData.ACTIVITY_TYPES.NONE,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Fearsome Power",
          type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        },
        build: {
          generateSave: true,
          generateTarget: true,
        },
        overrides: {
          // "you can use the Dragon's Terror benefit ... as a Bonus Action this turn"
          activationType: "bonus",
          activationCondition: "You dealt damage to a creature as part of the Attack or Magic action this turn",
          targetType: "creature",
          data: {
            save: {
              ability: ["wis"],
              dc: {
                calculation: "wis",
                formula: "",
              },
            },
            range: rangePatch({ units: "ft", value: 30 }),
          },
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const effects: IDDBEffectHint[] = [
      {
        name: "Frightened",
        options: { expiry: "sourceEnd" },
        statuses: ["Frightened"],
        activityMatch: "Fearsome Power",
      },
    ];

    const types = ["Acid", "Cold", "Fire", "Lightning", "Poison"];
    const activeType = this.ddbParser.isMuncher
      ? ""
      : (this.ddbParser._chosen?.find((a) => types.includes(a.label),
      )?.label ?? "");


    types.forEach((type) => {
      effects.push({
        name: `Dragonscarred Resistance: ${type}`,
        options: {
          transfer: true,
          disabled: !activeType.includes(type),
        },
        changes: [
          DDBEnricherData.ChangeHelper.damageResistanceChange(type),
        ],
      });
    });

    return effects;
  }

  override get clearAutoEffects(): boolean {
    return true;
  }
}
