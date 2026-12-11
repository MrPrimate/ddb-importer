import { DICTIONARY } from "../../../config/_module";
import DDBEnricherData from "../data/DDBEnricherData";
import Generic from "./Generic";
import { activitySave, rangePatch, targetPatch } from "../data/ActivityShapes";

/**
 * Bigby Presents: Glory of the Giants Keenness of the Stone Giant. Darkvision is DDB's modifier.
 * Stone Throw is DDB's ranged spell attack, routed here by name, using the ability this feat
 * increased (DDB's action carries it). A hit also forces a Strength save against 8 + your
 * Proficiency Bonus + that modifier or the target is knocked prone, which DDB's action leaves out:
 * that is a second, free save activity on the action linking Prone.
 * Extends Generic so DDB's action-matched activities still build on the feat.
 */
export default class KeennessOfTheStoneGiant extends Generic {

  static STONE_THROW = "Keenness of the Stone Giant: Stone Throw";

  static PRONE_SAVE = "Stone Throw: Prone Save";

  get isThrow(): boolean {
    return this.name === KeennessOfTheStoneGiant.STONE_THROW;
  }

  get #ability(): string {
    const definition = this.ddbParser.ddbDefinition;
    const statId = definition && "abilityModifierStatId" in definition ? definition.abilityModifierStatId : null;
    return DICTIONARY.actor.abilities.find((stat) => stat.id === statId)?.value ?? "str";
  }

  // Generic builds DDB's action-matched activities; the prone save adds to them
  override get addToDefaultAdditionalActivities(): boolean {
    return this.isThrow;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (!this.isThrow) return [];
    return [
      {
        init: {
          name: KeennessOfTheStoneGiant.PRONE_SAVE,
          type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        },
        build: {
          generateSave: true,
          generateActivation: true,
          generateTarget: true,
          generateRange: true,
          saveOverride: activitySave({
            ability: ["str"],
            calculation: this.#ability,
          }),
          activationOverride: { type: "special", value: null, condition: "Your Stone Throw hits" },
          targetOverride: targetPatch({ type: "creature", count: "1" }),
          rangeOverride: rangePatch({ units: "ft", value: "60" }),
        },
        overrides: {
          noConsumeTargets: true,
          noTemplate: true,
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.isThrow) return [];
    return [
      {
        name: "Prone",
        activityMatch: KeennessOfTheStoneGiant.PRONE_SAVE,
        statuses: ["Prone"],
      },
    ];
  }

}
