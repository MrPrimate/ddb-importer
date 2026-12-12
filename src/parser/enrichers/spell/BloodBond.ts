import DDBEnricherData from "../data/DDBEnricherData";
import { hitDieActivityNames, hitDieHealActivities } from "./_HitDiceSpell";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, descriptionPatch, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Grim Hollow blood magic: three Hit Point Dice are spent with the slot and rolled as the touched
 * creature's Temporary Hit Points, one heal per die size; it carries the bond for the hour. Ending
 * the bond early deals Necrotic damage equal to the Temporary Hit Points left, entered by hand in
 * Bond Broken. The longer durations of higher slots are left to the table.
 */
export default class BloodBond extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      ...hitDieHealActivities({
        name: "Cast Spell",
        count: 3,
        temp: true,
        target: targetPatch({ type: "creature", count: "1", choice: false, special: "", template: templatePatch(), override: true }),
      }).map((activity) => ({ ...activity, build: { ...activity.build, noeffect: false } })),
      slotFreeActivity({
        name: "Bond Broken",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "The bonded creature ends the spell early",
        }),
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "The bonded creature",
          template: templatePatch(),
          override: true,
        }),
        build: {
          generateDamage: true,
          noeffect: true,
          damageParts: [DDBEnricherData.basicDamagePart({ customFormula: "0", type: "necrotic", scalingMode: "none", scalingNumber: null })],
        },
        overrides: {
          data: { description: descriptionPatch({ chatFlavor: "Enter the Temporary Hit Points the creature has left from the spell as a situational bonus; it also loses them." }) },
        },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Blood Bond",
        activitiesMatch: hitDieActivityNames("Cast Spell"),
        options: {
          durationSeconds: 3600,
          description: "You and the caster know the direction and distance to each other and can speak telepathically, and the caster can target you with Self or Touch spells at any distance on the same plane. You can end the spell early, losing the remaining Temporary Hit Points and taking that much Necrotic damage.",
        },
      },
    ];
  }

}
