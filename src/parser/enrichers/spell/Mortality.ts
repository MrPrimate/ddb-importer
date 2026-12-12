import DDBEnricherData from "../data/DDBEnricherData";
import { hitDieActivityNames, hitDieDamageActivities } from "./_HitDiceSpell";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, descriptionPatch } from "../data/ActivityShapes";

const TARGET: I5eActivityTarget = {
  override: true,
  affects: { count: "1", type: "creature", choice: false, special: "An Aberration, Celestial, Elemental, Fey or Fiend" },
  template: {},
};

/**
 * Grim Hollow blood magic: five Hit Point Dice are spent with the slot, and the target makes a
 * Charisma save, one save per die size. A failure lowers its Hit Point maximum by the roll (a
 * `maximum` damage part, which spares a success) and applies Mortality: no damage Resistances or
 * Immunities and the Humanoid type. Mortal Wound is the extra 1d4 Necrotic each time it takes
 * damage. The matching loss of current Hit Points and the permanent death are by hand.
 */
export default class Mortality extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      ...hitDieDamageActivities({ name: "Cast Spell", count: 5, type: "maximum", save: "cha", onSave: "none", target: TARGET })
        .map((activity) => ({
          ...activity,
          build: { ...activity.build, noeffect: false },
          overrides: {
            data: { description: descriptionPatch({ chatFlavor: "The damage lowers the Hit Point maximum; the creature's current Hit Points drop by the same amount." }) },
          },
        })),
      slotFreeActivity({
        name: "Mortal Wound",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "Each time the mortal creature takes damage",
        }),
        target: TARGET,
        build: {
          noeffect: true,
          generateDamage: true,
          damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, type: "necrotic", scalingMode: "none", scalingNumber: null })],
        },
        overrides: { data: { sort: 10 } },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Mortality",
        activitiesMatch: hitDieActivityNames("Cast Spell"),
        options: {
          description: "You lose all damage Resistances and Immunities, your creature type is Humanoid, and you take an extra 1d4 Necrotic damage each time you take damage. If you drop to 0 Hit Points, these changes become permanent and you die.",
        },
        changes: [
          // an empty override leaves the set holding one blank entry, which matches no damage type
          DDBEnricherData.ChangeHelper.overrideChange("", 30, "system.traits.dr.value"),
          DDBEnricherData.ChangeHelper.overrideChange("", 30, "system.traits.di.value"),
          DDBEnricherData.ChangeHelper.overrideChange("humanoid", 30, "system.details.type.value"),
        ],
      },
    ];
  }

}
