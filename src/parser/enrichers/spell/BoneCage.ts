import DDBEnricherData from "../data/DDBEnricherData";
import { SELF_RANGE, SELF_TARGET, slotFreeActivity } from "./_SlotFreeActivity";
import { actionActivation, activityActivation, activitySave, activityTarget, activityTemplate, descriptionPatch, savePatch } from "../data/ActivityShapes";

/**
 * DDB rolled the eruption as the cast. The cast draws the bones (a self utility), and each Small or
 * larger corpse in range adds temporary hit points by its size: one slot-free heal per size, rolled
 * once per corpse and added together by hand, since dnd5e keeps the higher of two temporary hit
 * point values rather than their sum. Erupt (slot-free, an action on a later turn) is a Dexterity
 * save for every other creature in range against piercing damage equal to the caster's remaining
 * temporary hit points, which the caster then loses by hand. The radius grows by 10 feet per slot
 * level above 5th.
 */
export default class BoneCage extends DDBEnricherData {

  static RADIUS = "20 + 10 * (@item.level - 5)";

  static CORPSES: [string, number, number, number][] = [
    ["Small", 1, 6, 1],
    ["Medium", 1, 8, 2],
    ["Large", 1, 10, 5],
    ["Huge", 1, 12, 12],
    ["Gargantuan", 1, 20, 25],
  ];

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Draw Bones",
      noTemplate: true,
      data: {
        sort: 1,
        save: savePatch({ ability: [] }),
        target: SELF_TARGET,
        range: SELF_RANGE,
      },
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const corpses = BoneCage.CORPSES.map(([size, number, denomination, bonus], i) => slotFreeActivity({
      name: `${size} Corpse`,
      type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
      activation: activityActivation({
        type: "special",
        value: 1,
        condition: `Each ${size} corpse within range when you cast the spell`,
      }),
      target: SELF_TARGET,
      build: {
        generateRange: true,
        rangeOverride: SELF_RANGE,
        generateHealing: true,
        healingPart: DDBEnricherData.basicDamagePart({ number, denomination, bonus: `${bonus}`, type: "temphp", scalingMode: "none", scalingNumber: null }),
      },
      overrides: {
        data: {
          sort: 2 + i,
          description: descriptionPatch({ chatFlavor: "Roll once for each corpse of this size and apply the total of all the corpse rolls as temporary hit points." }),
        },
      },
    }));
    return [
      ...corpses,
      slotFreeActivity({
        name: "Erupt",
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        activation: actionActivation("On a later turn; expends all your remaining temporary hit points"),
        target: activityTarget({
          type: "creature",
          special: "Each other creature within range",
          template: activityTemplate({ type: "radius", size: BoneCage.RADIUS }),
        }),
        build: {
          noeffect: true,
          generateRange: true,
          rangeOverride: SELF_RANGE,
          generateSave: true,
          saveOverride: activitySave({ ability: ["dex"], calculation: "spellcasting" }),
          generateDamage: true,
          onSave: "half",
          damageParts: [
            DDBEnricherData.basicDamagePart({ type: "piercing", customFormula: "@attributes.hp.temp", scalingMode: "none", scalingNumber: null }),
          ],
        },
        overrides: {
          data: {
            sort: 7,
            description: descriptionPatch({ chatFlavor: "The damage is your remaining temporary hit points; remove them after the eruption." }),
          },
        },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

}
