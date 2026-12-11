import DDBEnricherData from "../../data/DDBEnricherData";
import { activationPatch } from "../../data/ActivityShapes";

export default class BeastsOfIllOmen extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.CAST;
  }

  override get activity(): IDDBActivityData {
    return {
      addSpellUuid: "Summon Beast",
      activationType: "bonus",
      addItemConsume: true,
      itemConsumeTargetName: "Sorcery Points",
      itemConsumeValue: 3,
      data: {
        activation: activationPatch({
          override: true,
        }),
        spell: {
          spellbook: true,
          properties: ["material"],
        },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        duplicate: true,
        overrides: {
          data: {
            activation: activationPatch({
              type: "minute",
              value: 1,
              override: true,
            }),
            spell: {
              spellbook: true,
              properties: ["concentration", "material"],
            },
          },
        },
      },
    ];
  }
}
