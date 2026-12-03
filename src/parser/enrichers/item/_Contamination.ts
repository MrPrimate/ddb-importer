import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity } from "./_ItemActivities";

/**
 * The Hit Point maximum loss some Dungeons of Drakkenheim items inflict, equal to the necrotic
 * damage just taken: dnd5e's "maximum" damage lowers hp.tempmax, which a long rest clears. The
 * amount comes from another roll, so the formula is 0 and it is entered as the situational bonus.
 */
export function hitPointMaximumLoss(condition: string, build: IDDBActivityBuild = {}): IDDBAdditionalActivity {
  return itemActivity("Reduce Hit Point Maximum", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
    activationCondition: `${condition}: enter the necrotic damage taken as the situational bonus; the reduction lasts until you finish a long rest`,
    data: {
      damage: { includeBase: false, parts: [DDBEnricherData.basicDamagePart({ customFormula: "0", types: ["maximum"] })] },
      duration: { value: "", units: "inst", special: "", override: true },
    },
  }, build);
}

/**
 * The creature an item protected or dosed earlier, when the follow-up lands on it rather than on the
 * user (Aqua Expurgo given to an ally).
 */
export function dosedCreatureBuild(): IDDBActivityBuild {
  return {
    targetOverride: { override: true, affects: { type: "creature", count: "1", choice: false }, template: {} } as IDDBActivityBuild["targetOverride"],
    rangeOverride: { override: true, value: null, units: "spec", special: "The creature that took the dose" } as IDDBActivityBuild["rangeOverride"],
  };
}

/**
 * Necrotic damage a Drakkenheim item deals the creature that took it. Where the text says it "can't
 * be reduced or prevented", dnd5e still applies resistance, so the condition says to apply it in full.
 */
export function selfNecrotic(
  name: string,
  part: I5eDamagePart,
  condition: string,
  overrides: IDDBActivityData = {},
  { unpreventable = true, build = {} }: { unpreventable?: boolean; build?: IDDBActivityBuild } = {},
): IDDBAdditionalActivity {
  return itemActivity(name, DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
    ...overrides,
    activationCondition: unpreventable ? `${condition}; the damage can't be reduced or prevented` : condition,
    data: {
      damage: { includeBase: false, parts: [part] },
      duration: { value: "", units: "inst", special: "", override: true },
      ...overrides.data,
    },
  }, build);
}
