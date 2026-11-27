import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";

/**
 * The cast is DDB's ranged spell attack. On a hit, each other creature within 5 feet of the target
 * makes a Dexterity save and takes half the target's damage on a failure, nothing on a success. The
 * explosion is a slot-free save that rolls 0, with half the target's damage entered as its
 * situational bonus, since dnd5e cannot pass a damage total from one activity to another.
 */
export default class ConjureCannonball extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Attack",
      data: {
        sort: 1,
        target: {
          override: true,
          affects: { count: "1", type: "creatureOrObject", choice: false, special: "A target you can see" },
          template: {},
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
        name: "Explosion Save",
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        activation: { type: "special", value: 1, condition: "The cannonball hits: half the target's damage (enter it as the situational bonus)" },
        target: {
          override: true,
          affects: { count: "", type: "creature", choice: false, special: "Each creature other than the target within 5 feet of it" },
          template: {},
        },
        build: {
          noeffect: true,
          generateSave: true,
          saveOverride: { ability: ["dex"], dc: { calculation: "spellcasting", formula: "" } },
          generateDamage: true,
          onSave: "none",
          damageParts: [
            DDBEnricherData.basicDamagePart({ customFormula: "0", types: ["bludgeoning"], scalingMode: "none" }),
          ],
        },
        overrides: { data: { sort: 2 } },
      }),
    ];
  }

}
