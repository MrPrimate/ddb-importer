import DDBEnricherData from "../data/DDBEnricherData";
import { SELF_RANGE, slotFreeActivity } from "./_SlotFreeActivity";

/**
 * The cast enchants the touched weapon: it becomes magical (an already magic weapon can be chosen)
 * and its attacks deal an extra 2d6 necrotic. DDB rolled the burst as the cast; it is a slot-free
 * bonus action (Dark Burst) that ends the spell, a Wisdom save for each chosen creature within 30
 * feet against 4d6 necrotic (half on a success) and Frightened for 1 minute on a failure. The
 * Frightened creature repeats the save at the end of each of its turns (Repeat Save). Dark Burst
 * leaves dropping the concentration to the caster, and the light the weapon puts out is left to the
 * table.
 */
export default class MalignedWeapon extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.ENCHANT;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Imbue Weapon",
      noTemplate: true,
      data: {
        target: {
          override: true,
          affects: { count: "1", type: "", choice: false, special: "A weapon you touch" },
          template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
        },
        restrictions: {
          type: "weapon",
          allowMagical: true,
        },
      },
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Dark Burst",
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        activation: { type: "bonus", value: 1, condition: "While holding the weapon; ends the spell" },
        target: {
          override: true,
          affects: { count: "", type: "creature", choice: true, special: "Creatures of your choice you can see" },
          template: { count: "", contiguous: false, type: "radius", size: "30", width: "", height: "", units: "ft" },
        },
        build: {
          generateRange: true,
          rangeOverride: SELF_RANGE,
          generateSave: true,
          saveOverride: { ability: ["wis"], dc: { calculation: "spellcasting", formula: "" } },
          generateDamage: true,
          onSave: "half",
          damageParts: [
            DDBEnricherData.basicDamagePart({ number: 4, denomination: 6, type: "necrotic", scalingMode: "none", scalingNumber: null }),
          ],
        },
      }),
      slotFreeActivity({
        name: "Repeat Save",
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        activation: { type: "special", value: 1, condition: "The end of each of the frightened creature's turns" },
        build: {
          noeffect: true,
          generateSave: true,
          saveOverride: { ability: ["wis"], dc: { calculation: "spellcasting", formula: "" } },
          generateDamage: false,
        },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Infernal Blessing",
        type: "enchant",
        activityMatch: "Imbue Weapon",
        magicalBonus: {
          makeMagical: true,
          bonus: null,
          nameAddition: null,
        },
        options: {
          durationSeconds: 3600,
          description: "This weapon is a magic weapon, extinguishes mundane light within 30 feet, and deals an extra 2d6 necrotic damage on a hit.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.unsignedAddChange(
            JSON.stringify({ number: 2, denomination: 6, bonus: "", types: ["necrotic"] }),
            20,
            "activities[attack].damage.parts",
          ),
        ],
      },
      {
        name: "Maligned Weapon: Frightened",
        activityMatch: "Dark Burst",
        statuses: ["Frightened"],
        options: {
          durationSeconds: 60,
          description: "Frightened for 1 minute. Repeat the Wisdom saving throw at the end of each of your turns, ending the effect on a success.",
        },
        midiChanges: [
          DDBEnricherData.ChangeHelper.overrideChange(
            `label=${this.data.name} (End of Turn),turn=end,saveDC=@attributes.spell.dc,saveAbility=wis,saveMagic=true,killAnim=true`,
            20,
            "flags.midi-qol.OverTime",
          ),
        ],
      },
    ];
  }

}
