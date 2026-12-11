import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { actionActivation, activityActivation, targetPatch } from "../data/ActivityShapes";

/**
 * DDB made this an Intelligence save with damage on the cast. There is no save: the target is
 * banished for the duration. It can use its action for an Intelligence check against the spell save
 * DC (Escape Check), escaping on a success and taking 4d6 Psychic on a failure (Failed Escape
 * Damage). The Contamination Level the caster gains is recorded by hand.
 */
export default class BanishToTheSpaceBetweenWorlds extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        sort: 1,
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "A creature you can see",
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
        name: "Escape Check",
        type: DDBEnricherData.ACTIVITY_TYPES.CHECK,
        activation: actionActivation("The banished creature tries to escape; a success ends the spell"),
        build: {
          noeffect: true,
          generateCheck: true,
          checkOverride: { ability: "int", associated: [], dc: { calculation: "spellcasting", formula: "" } },
        },
        overrides: { data: { sort: 2 } },
      }),
      slotFreeActivity({
        name: "Failed Escape Damage",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "The banished creature fails its Escape Check",
        }),
        build: {
          noeffect: true,
          generateDamage: true,
          damageParts: [
            DDBEnricherData.basicDamagePart({ number: 4, denomination: 6, type: "psychic", scalingMode: "none", scalingNumber: null }),
          ],
        },
        overrides: { data: { sort: 3 } },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Banish to the Space Between Worlds: Banished",
        activityMatch: "Cast",
        options: {
          description: "You are banished to the Space Between Worlds. As an action, make an Intelligence check against the caster's spell save DC: on a success you escape and the spell ends, on a failure you take 4d6 Psychic damage. When the spell ends you reappear in the space you left, or the nearest unoccupied space.",
        },
      },
    ];
  }

}
