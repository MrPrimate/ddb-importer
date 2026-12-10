import DDBEnricherData from "../data/DDBEnricherData";
import { durationPatch } from "../data/ActivityShapes";

export default class SongalsElementalSuffusion extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Save vs Damage",
      targetType: "enemy",
      removeSpellSlotConsume: true,
      noConsumeTargets: true,
      // the pulse on casting and at the start of each later turn is part of the spell, not an action
      activationType: "special",
      activationCondition: "When you cast the spell and at the start of each of your later turns",
      overrideActivation: true,
      data: {
        sort: 2,
        // used on later turns while concentrating, so it must not start (and replace) the concentration
        duration: durationPatch({ units: "inst", concentration: false, override: true }),
        target: {
          override: true,
          template: {
            contiguous: false,
            type: "radius",
            size: "15",
            units: "ft",
          },
        },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Cast",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          generateActivation: true,
          generateConsumption: true,
          generateDuration: true,
        },
        overrides: {
          name: "Cast",
          data: {
            sort: 1,
            midiProperties: { chooseEffects: true },
          },
        },
      },
    ];
  }

  /**
   * One effect per damage type, each with the flight, so the cast's card applies the chosen one.
   */
  override get effects(): IDDBEffectHint[] {
    const suffusions: IDDBEffectHint[] = ["Acid", "Cold", "Fire", "Lightning", "Thunder"].map((type) => ({
      name: `Elemental Suffusion: ${type}`,
      activityMatch: "Cast",
      options: {
        durationSeconds: 60,
      },
      changes: [
        DDBEnricherData.ChangeHelper.damageResistanceChange(type.toLowerCase()),
        DDBEnricherData.ChangeHelper.upgradeChange("30", 20, "system.attributes.movement.speeds.fly"),
        DDBEnricherData.ChangeHelper.upgradeChange("true", 2, "system.attributes.movement.hover"),
      ],
    }));
    return [
      ...suffusions,
      {
        activityMatch: "Save vs Damage",
        statuses: ["prone"],
        name: "Prone",
        // Prone lasts until the creature stands, not for the spell's minute
        options: { durationSeconds: null },
      },
    ];
  }

  override get combineDamageTypes(): boolean {
    return true;
  }

}
