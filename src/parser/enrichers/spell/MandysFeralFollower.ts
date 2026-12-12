import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, activitySummon, activityTransform, descriptionPatch, summonBonuses, summonMatch, transformProfile, transformSettings } from "../data/ActivityShapes";

/**
 * The cast touches one Medium or smaller beast, plus one more per slot level above 4th, and is one
 * of two activities, both spending the slot. Transform turns each beast into DDB's 2024 Commoner,
 * linked from the monster compendium (and munched into it if absent) by
 * resolveTransformProfileUuids, keeping its own hit points; its hit point dice and the Commoner's
 * skill pick are set by hand. Summon places the same Commoner instead, one per beast, for tables
 * that put the follower on the map as its own token (an ally, so it takes your disposition); its
 * profile is linked the same way in `cleanup`, and the beast's own hit points are set by hand.
 * Temporary Hit Points (slot-free, after the transformation) gives the 10 temporary hit points that
 * end the spell when they are gone. The duration (until the next midnight, or 24 hours) and
 * reverting are handled from the sheet.
 */
export default class MandysFeralFollower extends DDBEnricherData {

  // DDB monster id, as a "Name#ddbId" profile name
  static COMMONER_2024 = "Commoner#5194951";

  static TOUCH: I5eActivityRange = { override: true, units: "touch", value: null };

  // one beast per slot level from 4th
  static TARGET: I5eActivityTarget = {
    override: true,
    affects: { count: "@item.level - 3", type: "creature", choice: false, special: "A Medium or smaller beast you touch, plus one per slot level above 4th" },
    template: {},
  };

  static AFTER_TARGET: I5eActivityTarget = {
    override: true,
    affects: { count: "1", type: "creature", choice: false, special: "A beast you touched with the spell" },
    template: {},
  };

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.TRANSFORM;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Transform",
      noTemplate: true,
      data: {
        sort: 1,
        range: MandysFeralFollower.TOUCH,
        target: MandysFeralFollower.TARGET,
        transform: activityTransform({ customize: true, mode: "" }),
        settings: transformSettings({
          effects: ["origin", "otherOrigin", "spell"],
          keep: ["hp"],
          merge: [],
          other: [],
          spellLists: [],
          tempFormula: "",
          minimumAC: "",
          preset: "",
          transformTokens: true,
        }),
        profiles: [
          transformProfile({
            cr: "",
            minLevel: null,
            maxLevel: null,
            movement: [],
            name: MandysFeralFollower.COMMONER_2024,
            sizes: [],
            types: [],
          }),
        ],
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Summon",
          type: DDBEnricherData.ACTIVITY_TYPES.SUMMON,
        },
        build: {
          generateSummon: true,
          generateRange: true,
          rangeOverride: MandysFeralFollower.TOUCH,
          generateTarget: true,
          targetOverride: MandysFeralFollower.TARGET,
        },
        overrides: {
          name: "Summon",
          noTemplate: true,
          noeffect: true,
          data: {
            sort: 2,
            range: MandysFeralFollower.TOUCH,
            target: MandysFeralFollower.TARGET,
            summon: activitySummon(),
            // the follower is your ally
            match: summonMatch({ disposition: true }),
            bonuses: summonBonuses(),
            creatureSizes: [],
            creatureTypes: [],
            profiles: [
              {
                // a fixed id keeps the profile stable across re-imports
                _id: "ddbFeralCommoner",
                name: MandysFeralFollower.COMMONER_2024,
                count: "@item.level - 3",
                level: { min: null, max: null },
              },
            ],
          },
        },
      },
      slotFreeActivity({
        name: "Temporary Hit Points",
        type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "After the beast transforms, or the follower is placed",
        }),
        target: MandysFeralFollower.AFTER_TARGET,
        build: {
          generateRange: true,
          rangeOverride: MandysFeralFollower.TOUCH,
          generateHealing: true,
          healingPart: DDBEnricherData.basicDamagePart({ bonus: "10", type: "temphp", scalingMode: "none", scalingNumber: null }),
        },
        overrides: {
          data: {
            sort: 3,
            description: descriptionPatch({ chatFlavor: "The spell ends on this creature when it has no temporary hit points left." }),
          },
        },
      }),
    ];
  }

  /**
   * The summon's "Name#ddbId" profile is linked as the transform's is: the builder resolves only
   * transform profiles, so the summon's goes through the same resolver here (loaded on use, as it
   * reaches the monster parser).
   */
  override async cleanup(): Promise<void> {
    const activities = Object.values((this.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {});
    const summons = activities.filter((activity): activity is I5eSummonActivity => activity.type === "summon");
    if (summons.length === 0) return;
    const { resolveTransformProfileUuids } = await import(/* webpackMode: "eager" */ "../../companions/types/TransformProfiles");
    for (const summon of summons) {
      if (Array.isArray(summon.profiles)) await resolveTransformProfileUuids({ profiles: summon.profiles, is2014: false });
    }
  }

}
