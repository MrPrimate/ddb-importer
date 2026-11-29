import DDBEnricherData from "../data/DDBEnricherData";
import { hasItemSource, itemActivity } from "./_ItemActivities";

/**
 * Powered Armor (Lost Laboratory of Kwalish): +1 AC, Strength 18 and Advantage on death saves
 * (DDB's modifiers). As a bonus action, a charge from its energy cell (or 5 of your hit points)
 * powers one of six benefits: a 2d6 + 5 temporary hit point force field, a 15-foot flying speed for
 * 1 minute, an arm laser (+8 to hit, 120 feet, 2d6 radiant), translating writing over 1 minute,
 * breathable air for 1 hour, or 60-foot darkvision for 1 hour. The cell is found holding 2d10
 * charges and is not recharged.
 *
 * The item's uses are the cell's charges, up to 20, with a roll for the found cell's charges. Each
 * benefit spends one; paying with hit points instead is done by hand. A second, hit point target
 * would start ticked beside the charge in the usage dialog, so a use without the dialog would
 * spend both. The parse read the DM's optional
 * Battle of Wills saves as the armor's activities.
 *
 * Quests from the Infinite Staircase prints a different Powered Armor under the same name (24
 * charges, a damage-reducing reaction); only the Kwalish record is changed here.
 */
export default class PoweredArmor extends DDBEnricherData {

  static BOOSTERS = "Boosters";

  static DARKVISION = "Darkvision";

  get isKwalish(): boolean {
    return hasItemSource(this, 40);
  }

  override get stopDefaultActivity(): boolean {
    return this.isKwalish || super.stopDefaultActivity;
  }

  override get addAutoAdditionalActivities(): boolean {
    return this.isKwalish ? false : super.addAutoAdditionalActivities;
  }

  override get clearAutoStatusEffect(): boolean {
    return this.isKwalish || super.clearAutoStatusEffect;
  }

  #power(name: string, type: IDDBActivityType, overrides: IDDBActivityData = {}, build: IDDBActivityBuild = {}): IDDBAdditionalActivity {
    return itemActivity(name, type, {
      noConsumeTargets: false,
      addItemConsume: true,
      itemConsumeValue: "1",
      ...overrides,
      activationCondition: `One energy cell charge, or 5 hit points instead${overrides.activationCondition ? `; ${overrides.activationCondition}` : ""}`,
    }, {
      activationOverride: { type: "bonus", value: 1, condition: "" },
      ...build,
    });
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (!this.isKwalish) return [];
    const laser = [DDBEnricherData.basicDamagePart({ number: 2, denomination: 6, types: ["radiant"] })];
    const hour: I5eActivityDuration = { value: "1", units: "hour", special: "", override: true };
    return [
      this.#power("Force Field", DDBEnricherData.ACTIVITY_TYPES.HEAL, {
        data: {
          healing: DDBEnricherData.basicDamagePart({ number: 2, denomination: 6, bonus: "5", types: ["temphp"], scalingMode: "none" }),
          duration: { value: "", units: "inst", special: "", override: true },
        },
      }),
      this.#power(PoweredArmor.BOOSTERS, DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        noeffect: false,
        data: { duration: { value: "1", units: "minute", special: "", override: true } },
      }),
      this.#power("Arm Laser", DDBEnricherData.ACTIVITY_TYPES.ATTACK, {
        allowCritical: true,
        data: {
          attack: { ability: "none", bonus: "8", flat: true, type: { value: "ranged", classification: "weapon" } },
          damage: { includeBase: false, parts: laser },
          range: { value: "120", units: "ft", special: "", override: true },
          target: { override: true, affects: { type: "creature", count: "1", choice: false, special: "" }, template: {} },
          duration: { value: "", units: "inst", special: "", override: true },
          // dnd5e leaves attacks visible without requireMagic; the armor's powers need attunement
          visibility: { requireMagic: true },
        },
      }, {
        generateAttack: true,
        generateDamage: true,
        damageParts: laser,
      }),
      this.#power("Translate Writing", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationCondition: "up to one thousand words of nonmagical writing you can see",
        data: { duration: { value: "1", units: "minute", special: "", override: true } },
      }),
      this.#power("Air Supply", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationCondition: "you can breathe normally in any environment",
        data: { duration: hour },
      }),
      this.#power(PoweredArmor.DARKVISION, DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        noeffect: false,
        data: { duration: hour },
      }),
      itemActivity("Energy Cell Charges", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationCondition: "When the armor is found: its energy cell holds this many charges; mark the rest of the 20 spent",
        data: { roll: { formula: "2d10", prompt: false, visible: true, name: "Energy Cell Charges" }, duration: { value: "", units: "inst", special: "", override: true } },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.isKwalish) return [];
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Powered Armor: Boosters",
        activityMatch: PoweredArmor.BOOSTERS,
        changes: [helper.upgradeChange("15", 20, "system.attributes.movement.speeds.fly")],
        options: { transfer: false, durationSeconds: 60, description: "A flying speed of 15 feet." },
      },
      {
        name: "Powered Armor: Darkvision",
        activityMatch: PoweredArmor.DARKVISION,
        changes: [helper.upgradeChange("60", 20, "system.attributes.senses.ranges.darkvision")],
        options: { transfer: false, durationSeconds: 3600, description: "Darkvision to a range of 60 feet." },
      },
    ];
  }

  override get override(): IDDBOverrideData | null {
    if (!this.isKwalish) return null;
    return {
      retainUseSpent: true,
      uses: { max: "20", spent: 0, recovery: [], autoDestroy: false },
    };
  }

}
