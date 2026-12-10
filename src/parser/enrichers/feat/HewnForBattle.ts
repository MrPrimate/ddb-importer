import DDBEnricherData from "../data/DDBEnricherData";
import { durationPatch } from "../data/ActivityShapes";

/**
 * Frontiers of Eberron Gargoyle feat. Thickened Hide is re-chosen on each Short or Long Rest, so
 * it is a rest-activated utility that applies one of two self effects: 14 + Dex, or a flat 18.
 * Each formula is gated to no armor worn (a Shield still applies) and expires on the next rest,
 * when the rest card offers the choice again (the long rest card through a forward activity). DDB's always-on 14 + Dex modifier effect is cleared
 * so it cannot sit under the chosen thickness. The Claws come from DDB's action.
 */
export default class HewnForBattle extends DDBEnricherData {

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  // keeps the long rest forward alongside the Claws from DDB's action
  override get addToDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      // fixed so the long rest forward can point at it
      id: "utilityThickHide",
      name: "Thickened Hide",
      activationType: "shortRest",
      activationCondition: "You finish a Short or Long Rest; choose the thickness of your natural armor",
      targetType: "self",
      noConsumeTargets: true,
      data: {
        // perm keeps dnd5e from stamping an activity duration over the rest expiry
        duration: durationPatch({ units: "perm", value: "", override: true }),
        // two alternative effects: Midi prompts for one rather than applying both
        midiProperties: { chooseEffects: true },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      DDBEnricherData.longRestForward({
        targetId: "utilityThickHide",
        name: "Thickened Hide",
        condition: "You finish a Long Rest; choose the thickness of your natural armor",
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const description = "While you aren't wearing armor. A Shield still applies. Choose again when you finish a Short or Long Rest.";
    return [
      {
        name: "Thickened Hide: 14 + Dexterity",
        activityMatch: "Thickened Hide",
        options: {
          durationSeconds: null,
          expiry: "shortRest",
          description: `Base AC 14 + your Dexterity modifier. ${description}`,
        },
        changes: [
          DDBEnricherData.ChangeHelper.acUnarmoredFormulaAddChange("14 + @abilities.dex.mod", 15),
        ],
      },
      {
        name: "Thickened Hide: 18",
        activityMatch: "Thickened Hide",
        options: {
          durationSeconds: null,
          expiry: "shortRest",
          description: `Base AC 18. ${description}`,
        },
        changes: [
          DDBEnricherData.ChangeHelper.acUnarmoredFormulaAddChange("18", 15),
        ],
      },
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

}
