import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity } from "./_ItemActivities";

/**
 * Rakdos Riteknife (Guildmasters' Guide to Ravnica): a +1 dagger that traps the soul of each
 * creature it slays, up to five, dealing an extra 1d4 necrotic per soul held. Siphon Vitality
 * releases any number of souls as a bonus action for 1d10 hit points each. Annihilation, with all
 * five held, releases them as a reaction after a hit: a target under 75 hit points makes a DC 15
 * Constitution save or dies, and if it dies the property is spent until a long rest.
 *
 * The item's uses are the souls held (a new dagger holds none, so all five are spent): Imprison
 * Soul restores one (a sixth is lost: the spent count cannot go below 0), the releases spend
 * them, and the attack rolls a d4 per use left. DDB's own once per long rest use belongs to
 * Annihilation as its own use, which it does not spend: the lock applies only if the target dies,
 * so it is marked by hand then, and while marked the soul cost (5 + 5 per marked use) is more than
 * the dagger holds, so dnd5e refuses the use until the long rest clears it.
 */
export default class RakdosRiteknife extends DDBEnricherData {

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get activity(): IDDBActivityData {
    return {
      primaryOnly: true,
      data: {
        damage: {
          includeBase: true,
          parts: [DDBEnricherData.basicDamagePart({ customFormula: "(@item.uses.value)d4", types: ["necrotic"] })],
        },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity("Imprison Soul", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationCondition: "You slay a creature with an attack using the dagger; it holds at most five souls",
        noConsumeTargets: false,
        addItemConsume: true,
        itemConsumeValue: "-1",
      }),
      itemActivity("Siphon Vitality", DDBEnricherData.ACTIVITY_TYPES.HEAL, {
        noConsumeTargets: false,
        addItemConsume: true,
        itemConsumeValue: "1",
        addScalingMode: "amount",
        addConsumptionScalingMax: "@item.uses.value",
        data: {
          healing: DDBEnricherData.basicDamagePart({ customFormula: "(@scaling)d10", types: ["healing"] }),
          duration: { value: "", units: "inst", special: "", override: true },
        },
      }, {
        activationOverride: { type: "bonus", value: 1, condition: "" },
      }),
      itemActivity("Annihilation", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        activationCondition: "Immediately after you hit a creature with the dagger and deal damage, with five souls held; only a target with fewer than 75 hit points makes the save. If it dies, mark this property's use spent (it then can't be used until a long rest)",
        noConsumeTargets: false,
        addItemConsume: true,
        // five souls while unlocked; a marked lock doubles the cost past what the dagger can hold
        itemConsumeValue: "5 + 5 * @activity.uses.spent",
        noeffect: false,
        data: {
          save: { ability: ["con"], dc: { calculation: "", formula: "15" } },
          damage: { onSave: "none", parts: [] },
          duration: { value: "", units: "inst", special: "", override: true },
          range: { value: null, units: "spec", special: "The creature hit", override: true },
          target: { override: true, affects: { type: "creature", count: "1", choice: false, special: "" }, template: {} },
          uses: { spent: 0, max: "1", recovery: [{ period: "lr", type: "recoverAll" }] },
        },
      }, {
        activationOverride: { type: "reaction", value: 1, condition: "" },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Annihilated",
      activityMatch: "Annihilation",
      statuses: ["Dead"],
      options: { transfer: false, description: "The creature dies; it can be restored to life only by a wish spell." },
    }];
  }

  override get override(): IDDBOverrideData {
    return {
      retainUseSpent: true,
      // a lock marked after a kill survives a re-import
      retainActivityUseSpent: ["Annihilation"],
      uses: { max: "5", spent: 5, recovery: [], autoDestroy: false },
    };
  }

}
