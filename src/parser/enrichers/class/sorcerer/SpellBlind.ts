import DDBEnricherData from "../../data/DDBEnricherData";
import { activitySave, durationPatch, rangePatch, specialActivation, targetPatch, templatePatch } from "../../data/ActivityShapes";

export default class SpellBlind extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Spell Blind",
      targetType: "enemy",
      activationType: "action",
      activationCondition: "Hostile creatures starting their turn within 60 ft; lasts 1 minute (concentration)",
      addItemConsume: true,
      itemConsumeTargetName: "Sorcery Points",
      itemConsumeValue: "5",
      data: {
        behaviors: [
          DDBEnricherData.BehaviorHelper.activity({
            events: ["tokenTurnStart"],
            activityName: "Ongoing Save",
            excludeSelf: true,
          }),
        ],
        range: rangePatch({ units: "self" }),
        target: targetPatch({
          template: templatePatch({ count: "", contiguous: false, type: "radius", size: "60", width: "", height: "", units: "ft" }),
        }),
        duration: durationPatch({ units: "minute", value: "1" }),
      },
    };
  }

  override get clearAutoEffects(): boolean {
    return true;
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
          generateSave: true,
          saveOverride: activitySave({
            ability: ["con"],
            calculation: "spellcasting",
          }),
          activationOverride: specialActivation("Hostile creature starts its turn in the aura"),
          targetOverride: targetPatch({
            type: "enemy",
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

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Blinded",
        activityMatch: "Ongoing Save",
        statuses: ["Blinded"],
        options: {
          durationSeconds: 60,
          description: "Blinded until the empowered Flickering Aura ends.",
        },
      },
    ];
  }

}
