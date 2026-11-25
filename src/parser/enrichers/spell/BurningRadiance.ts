import DDBEnricherData from "../data/DDBEnricherData";

/**
 * DDB rolls the burn's 1d10 fire with the line's 10d8 radiant, so a save halves both. The burn is
 * the start-of-turn damage of a creature that failed its save, until someone takes an action to
 * douse it, so it is a slot-free damage activity and the failed save applies an "On Fire" tracker.
 */
export default class BurningRadiance extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        target: {
          override: true,
          prompt: true,
          affects: { count: "", type: "creature", choice: false, special: "" },
          template: { count: "", contiguous: false, type: "line", size: "60", width: "5", height: "", units: "ft" },
        },
      },
      removeDamageParts: true,
      damageParts: [
        DDBEnricherData.basicDamagePart({ number: 10, denomination: 8, type: "radiant", scalingMode: "none", scalingNumber: null }),
      ],
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Burning Damage",
          type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        },
        build: {
          generateDamage: true,
          generateConsumption: false,
          noSpellslot: true,
          noeffect: true,
          generateDuration: true,
          durationOverride: { units: "inst", concentration: false },
          generateActivation: true,
          activationOverride: {
            type: "special",
            value: 1,
            condition: "Start of a burning creature's turn, until someone takes an action to douse the fire",
          },
          generateTarget: true,
          targetOverride: {
            override: true,
            affects: { count: "1", type: "creature", choice: false, special: "" },
            template: {},
          },
          damageParts: [
            DDBEnricherData.basicDamagePart({ number: 1, denomination: 10, type: "fire", scalingMode: "none", scalingNumber: null }),
          ],
        },
        overrides: {
          noConsumeTargets: true,
          noSpellslot: true,
        },
      },
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Burning Radiance: On Fire",
        activityMatch: "Cast",
        options: {
          description: "You take 1d10 fire damage at the start of each of your turns until someone takes an action to douse the fire.",
        },
      },
    ];
  }

}
