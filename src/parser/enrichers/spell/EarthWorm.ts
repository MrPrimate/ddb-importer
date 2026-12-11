import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { actionActivation, activityActivation, activitySave, bonusActivation, targetPatch } from "../data/ActivityShapes";

const TARGET: I5eActivityTarget = { override: true, affects: { count: "1", type: "creature", choice: false, special: "A creature within 5 feet of the worm" }, template: {} };

/**
 * DDB rolled the bite and the swallowed damage together as the cast. Cast raises the worm; Bite is
 * the slot-free Bonus Action melee spell attack (3d8 + modifier Piercing), Swallow the Dexterity save
 * a Large or smaller creature makes after a hit, applying Swallowed (Blinded and Restrained, Total
 * Cover). Swallowed Damage is the 6d6 Bludgeoning at the start of each of the caster's turns and
 * Escape the swallowed creature's Athletics check. Moving the worm 30 feet is by hand.
 */
export default class EarthWorm extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        sort: 1,
        target: targetPatch({
          type: "space",
          count: "",
          choice: false,
          special: "An unoccupied point on the ground",
          override: true,
        }),
      },
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Bite",
        type: DDBEnricherData.ACTIVITY_TYPES.ATTACK,
        activation: bonusActivation("While the spell lasts"),
        target: TARGET,
        build: {
          noeffect: true,
          generateAttack: true,
          attackData: { type: "melee", classification: "spell" },
          generateDamage: true,
          damageParts: [DDBEnricherData.basicDamagePart({ number: 3, denomination: 8, bonus: "@mod", type: "piercing", scalingMode: "none", scalingNumber: null })],
        },
        overrides: { data: { sort: 2 } },
      }),
      slotFreeActivity({
        name: "Swallow",
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "The Bite hits a Large or smaller creature",
        }),
        target: TARGET,
        build: {
          generateSave: true,
          saveOverride: activitySave({ ability: ["dex"], calculation: "spellcasting" }),
          generateDamage: false,
        },
        overrides: { data: { sort: 3, flags: { ddbimporter: { joinConcentration: true } } } },
      }),
      slotFreeActivity({
        name: "Swallowed Damage",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "At the start of each of your turns, to each swallowed creature",
        }),
        target: { ...TARGET, affects: { ...TARGET.affects, special: "A swallowed creature" } },
        build: {
          noeffect: true,
          generateDamage: true,
          damageParts: [DDBEnricherData.basicDamagePart({ number: 6, denomination: 6, type: "bludgeoning", scalingMode: "none", scalingNumber: null })],
        },
        overrides: { data: { sort: 4 } },
      }),
      slotFreeActivity({
        name: "Escape",
        type: DDBEnricherData.ACTIVITY_TYPES.CHECK,
        activation: actionActivation("A swallowed creature tries to escape; on a success it lands Prone within 10 feet of the worm"),
        target: { ...TARGET, affects: { ...TARGET.affects, special: "A swallowed creature" } },
        build: {
          noeffect: true,
          generateCheck: true,
          checkOverride: { ability: "str", associated: ["ath"], dc: { calculation: "spellcasting", formula: "" } },
        },
        overrides: { data: { sort: 5 } },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Earth Worm: Swallowed",
        statuses: ["Blinded", "Restrained"],
        activityMatch: "Swallow",
        options: {
          durationSeconds: null,
          description: "You are swallowed by the worm: Blinded and Restrained, with Total Cover against attacks and other effects outside it, and you take 6d6 Bludgeoning damage at the start of each of the caster's turns. As an action, make a Strength (Athletics) check against the caster's spell save DC to be regurgitated Prone within 10 feet of the worm.",
        },
      },
    ];
  }

}
