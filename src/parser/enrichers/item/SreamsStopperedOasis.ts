import DDBEnricherData from "../data/DDBEnricherData";
import SRDSummonItem from "./SRDSummonItem";
import { itemFeature } from "./_ItemActivities";
import { selfRange } from "../data/ActivityShapes";

/**
 * Sream's Stoppered Oasis (The Griffon's Saddlebag: Book Two): an action pours it out (DDB's use,
 * spending the decanter, which stays at quantity 0 so the oasis's activities stay usable) to grow a
 * 100-foot-square oasis over 10 minutes. Food and water for fifteen humanoids or five steeds; friendly
 * creatures in it can't be frightened and regain an extra 1d4 Hit Dice on a long rest (Oasis Shelter,
 * applying an effect to them). Under an alarm spell, each
 * creature that sets it off calls a swarm of poisonous snakes, at most three (the SRD summon table's
 * entry, which this extends): friendly but not taking commands, rolling initiative as a group, and
 * gone at 0 hit points or when no hostile creature is left in the oasis.
 */
export default class SreamsStopperedOasis extends SRDSummonItem {

  static POUR = "Pour Out the Oasis";

  static SHELTER = "Oasis Shelter";

  override get activity(): IDDBActivityData {
    return {
      name: SreamsStopperedOasis.POUR,
      activationType: "action",
      activationCondition: "Pour the water over the planter: the oasis grows to fill up to a 100-foot square over 10 minutes. It ends early if dispel magic is cast on it at 5th level or higher. The empty decanter stays on your sheet until you delete it",
      targetType: "self",
      noTemplate: true,
      data: {
        range: selfRange(),
        duration: { value: "24", units: "hour", special: "", override: true },
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const summons: IDDBAdditionalActivity[] = (super.additionalActivities ?? []).map((summon) => ({
      ...summon,
      build: {
        ...summon.build,
        activationOverride: {
          type: "special",
          value: null,
          condition: "A creature sets off the oasis's alarm: one swarm for each creature, at most 3. The swarms are friendly to you and your companions but don't obey commands; roll their initiative as a group",
        },
      },
      overrides: {
        ...summon.overrides,
        noConsumeTargets: true,
        data: {
          ...summon.overrides?.data,
          duration: { value: "", units: "spec", special: "Until it drops to 0 hit points or no hostile creatures remain in the oasis", override: true },
          range: { value: null, units: "spec", special: "Within the oasis", override: true },
        },
      },
    }));
    return [
      itemFeature(SreamsStopperedOasis.SHELTER, {
        activationType: "special",
        condition: "Friendly creatures within the oasis while it lasts",
        targetCreature: true,
        targetCount: "",
        rangeSpecial: "Within the oasis",
        duration: { value: "24", units: "hour" },
        effects: true,
      }),
      ...summons,
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Sream's Oasis",
      activityMatch: SreamsStopperedOasis.SHELTER,
      changes: [DDBEnricherData.ChangeHelper.conditionImmunityChange("frightened")],
      options: {
        transfer: false,
        durationSeconds: 86400,
        description: "A friendly creature within the oasis can't be frightened and regains an extra 1d4 Hit Dice when it finishes a long rest there. Remove the effect when it leaves.",
      },
    }];
  }

  // the oasis's activities live on the decanter, so the spent copy stays at quantity 0
  override get override(): IDDBOverrideData {
    return { ...super.override, spendOwnQuantity: true };
  }

}
