import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Obojima Light Foot. The +1 AC applies while not wearing heavy armor: an effect-level condition on
 * the equipped armor's type suppresses it during data prep. dnd5e only gathers the equipped armor
 * before effects apply from 6.1.0 (#7705); on 6.0.x the condition sees no armor and the bonus stays
 * on. Nonmagical difficult terrain is ignored in any armor, so it is a separate effect. Moving
 * through hostile creatures is description only; trading an attack for movement is DDB's Combat
 * Movement action.
 */
export default class LightFoot extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Light Foot: AC Bonus",
        options: {
          transfer: true,
          description: "+1 bonus to AC while you aren't wearing heavy armor.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.signedAddChange("1", 20, "system.attributes.ac.bonus"),
        ],
        data: {
          system: {
            conditions: DDBEnricherData.ChangeHelper.conditions({
              o: "NOT",
              v: { k: "attributes.ac.equippedArmor.system.type.value", o: "exact", v: "heavy" },
            }),
          },
        },
      },
      {
        name: "Light Foot: Difficult Terrain",
        options: {
          transfer: true,
          description: "Nonmagical difficult terrain costs you no extra movement.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.unsignedAddChange("nonmagical", 20, "system.attributes.movement.ignoredDifficultTerrain"),
        ],
      },
    ];
  }

}
