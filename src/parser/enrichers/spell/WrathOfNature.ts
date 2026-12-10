import DDBEnricherData from "../data/DDBEnricherData";
import { castPlacer, ongoingAttack, ongoingTrigger } from "./_SpellRegions";
import { durationPatch } from "../data/ActivityShapes";

/**
 * The cast animates a 60-foot cube whose grass is difficult terrain for the caster's enemies, and
 * rolls nothing itself. Each part of the grove is its own slot-free roll, used when the text says:
 * the trees' Dexterity save at the start of the caster's turns (all or nothing, DDB's first damage
 * part), the roots' Strength save at the end of them (Restrained until the spell ends, so it joins
 * the spell's concentration, with an Athletics escape), and the Bonus Action rock (a ranged spell
 * attack with DDB's second damage part, then a Strength save against Prone). Which creatures are
 * near a tree is the table's call, so no region fires these.
 */
export default class WrathOfNature extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return castPlacer([DDBEnricherData.BehaviorHelper.difficultTerrain({ types: ["plants"] })]);
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const trees = ongoingTrigger({
      name: "Trees",
      condition: "Start of each of your turns: each enemy within 10 feet of a tree in the cube",
      affects: "enemy",
      damageParts: [0],
      saveAbility: "dex",
    });
    const rock = ongoingAttack({
      name: "Rock",
      condition: "A creature you can see in the cube",
      affects: "creature",
      activation: "bonus",
    });
    return [
      {
        ...trees,
        overrides: { ...trees.overrides, data: { ...trees.overrides?.data, damage: { onSave: "none" } } },
      },
      ongoingTrigger({
        name: "Roots and Vines",
        condition: "End of each of your turns: one creature of your choice on the ground in the cube",
        affects: "creature",
        noDamage: true,
        saveAbility: "str",
        joinConcentration: true,
        keepSpellDuration: true,
      }),
      {
        init: { name: "Escape Check", type: DDBEnricherData.ACTIVITY_TYPES.CHECK },
        build: {
          generateDuration: true,
          durationOverride: durationPatch({ units: "inst", concentration: false }),
          generateCheck: true,
          generateTarget: false,
          generateRange: false,
          generateConsumption: false,
          noSpellslot: true,
          checkOverride: {
            ability: "",
            associated: ["ath"],
            dc: { calculation: "spellcasting", formula: "" },
          },
        },
        overrides: { noeffect: true, noTemplate: true, activationType: "action" },
      },
      {
        ...rock,
        build: { ...rock.build, partialDamageParts: [1] },
        overrides: {
          ...rock.overrides,
          data: { ...rock.overrides?.data, attack: { type: { value: "ranged", classification: "spell" } } },
        },
      },
      ongoingTrigger({
        name: "Rock: Prone",
        condition: "Hit by the rock",
        affects: "creature",
        noDamage: true,
        saveAbility: "str",
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Wrath of Nature: Restrained",
        activityMatch: "Roots and Vines",
        statuses: ["Restrained"],
      },
      {
        name: "Wrath of Nature: Prone",
        activityMatch: "Rock: Prone",
        statuses: ["Prone"],
        // lasts until the creature stands, not for the spell's minute
        options: { durationSeconds: null },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      data: {
        system: {
          target: {
            affects: {
              type: "enemy",
            },
          },
        },
      },
    };
  }

}
