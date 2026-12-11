import DDBEnricherData from "../data/DDBEnricherData";
import { activityActivation } from "../data/ActivityShapes";

/**
 * Northlands Ice Mastery, the "Fimbulwinter's Grasp" DDB action: after dealing Cold damage with a
 * spell of level 1+, spend a use for one of three effects on the creature. None has an initial
 * save; the Restrained and the Vulnerability end on a later save against your spell save DC (or
 * 10 Bludgeoning or Fire damage for the ice), rolled by hand.
 */
export default class FimbulwintersGrasp extends DDBEnricherData {

  static TRIGGER = "You deal Cold damage to a creature with a spell of level 1 or higher";

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  /** "Coated in Ice" builds the Restrained effect, so the one the parser reads from the text is dropped. */
  override get clearAutoStatusEffect(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Numbing Cold",
      activationType: "special",
      activationCondition: FimbulwintersGrasp.TRIGGER,
      targetType: "creature",
      addItemConsume: true,
    };
  }

  static option(name: string): IDDBAdditionalActivity {
    return {
      init: { name, type: DDBEnricherData.ACTIVITY_TYPES.UTILITY },
      build: {
        generateConsumption: true,
        generateTarget: true,
        generateActivation: true,
        activationOverride: activityActivation({ type: "special", value: 1, condition: FimbulwintersGrasp.TRIGGER }),
      },
      overrides: { targetType: "creature", addItemConsume: true },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      FimbulwintersGrasp.option("Coated in Ice"),
      FimbulwintersGrasp.option("Cold Vulnerability"),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Numbing Cold",
        activityMatch: "Numbing Cold",
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange("ability.dex", 20, "flags.automated-conditions-5e.check.disadvantage"),
        ],
        options: { durationSeconds: 60, description: "Disadvantage on Dexterity checks." },
      },
      {
        name: "Coated in Ice: Restrained",
        activityMatch: "Coated in Ice",
        statuses: ["Restrained"],
        options: {
          durationSeconds: null,
          description: "Restrained until it succeeds on a Dexterity save against the spell save DC (made at the end of each of its turns) or takes 10 Bludgeoning or Fire damage.",
        },
      },
      {
        name: "Cold Vulnerability",
        activityMatch: "Cold Vulnerability",
        changes: [DDBEnricherData.ChangeHelper.damageVulnerabilityChange("cold")],
        options: { durationSeconds: 60, description: "Vulnerability to Cold damage; a Constitution save against the spell save DC at the end of each of its turns ends it." },
      },
    ];
  }

}
