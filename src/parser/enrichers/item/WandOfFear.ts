import DDBEnricherData from "../data/DDBEnricherData";
import { activitySave, rangePatch, selfRange, targetPatch, templatePatch } from "../data/ActivityShapes";

export default class WandOfFear extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Command",
      type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
      addItemConsume: true,
      noeffect: true,
      data: {
        save: activitySave({
          ability: ["wis"],
          dc: "15",
        }),
        range: rangePatch({ units: "ft", value: "60" }),
        target: targetPatch({
          type: "creature",
          count: "1",
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Cone of Fear",
          type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        },
        build: {
          generateSave: true,
          generateTarget: true,
          generateConsumption: true,
          saveOverride: activitySave({
            ability: ["wis"],
            dc: "15",
          }),
          targetOverride: targetPatch({
            type: "creature",
            template: templatePatch({ type: "cone", size: "60", units: "ft" }),
          }),
          rangeOverride: selfRange(),
        },
        overrides: {
          addItemConsume: true,
          itemConsumeValue: 2,
        },
      },
    ];
  }

  // casts of Command (both printings) and Fear (2024) replace these activities when the spells
  // are in the spells compendium; the 2014 Cone of Fear is not the Fear spell and has no cast
  override async cleanup(): Promise<void> {
    this.removeActivitiesCopiedByCast([
      { spell: "Command", matches: (activity) => activity.name === "Command" },
      { spell: "Fear", matches: (activity) => activity.name === "Cone of Fear" },
    ]);
  }
}
