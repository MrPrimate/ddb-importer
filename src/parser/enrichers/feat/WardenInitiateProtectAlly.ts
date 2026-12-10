import DDBEnricherData from "../data/DDBEnricherData";
import { rangePatch } from "../data/ActivityShapes";

/**
 * Frontiers of Eberron Warden Initiate, the "Protect Ally" DDB action: Interception's shape with a
 * 1d6 + Proficiency Bonus reduction, once per Short or Long Rest.
 */
export default class WardenInitiateProtectAlly extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      // the id DDB's matching action gave the activity before this enricher, kept for re-imports
      id: "rollWaInPrAlfNe0",
      name: "Protect Ally",
      activationType: "reaction",
      activationCondition: "A creature you can see hits another creature within 5 feet of you with an attack roll",
      targetType: "creature",
      targetCount: 1,
      addItemConsume: true,
      data: {
        range: rangePatch({ units: "ft", value: 5, override: true }),
        roll: {
          prompt: false,
          visible: true,
          formula: "1d6 + @prof",
          name: "Reduce Damage Roll",
        },
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        midiOnly: true,
        name: "Protect Ally (Automation)",
        activityMatch: "Protect Ally",
        // applied to the protected creature, as Interception: Midi adds traits.dm values to the
        // damage, so the reduction is negative, and DAE rolls the inline term when it creates the
        // effect, after resolving @prof from the warden
        options: {
          durationSeconds: 6,
        },
        midiChanges: [
          DDBEnricherData.ChangeHelper.overrideChange("-[[1d6 + @prof]]", 20, "system.traits.dm.midi.mwak"),
          DDBEnricherData.ChangeHelper.overrideChange("-[[1d6 + @prof]]", 20, "system.traits.dm.midi.rwak"),
          DDBEnricherData.ChangeHelper.overrideChange("-[[1d6 + @prof]]", 20, "system.traits.dm.midi.rsak"),
          DDBEnricherData.ChangeHelper.overrideChange("-[[1d6 + @prof]]", 20, "system.traits.dm.midi.msak"),
        ],
        daeSpecialDurations: ["isDamaged"],
      },
    ];
  }

}
