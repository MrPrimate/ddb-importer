import DDBEnricherData from "../data/DDBEnricherData";
import {
  castFallbacks,
  dropCastFallbacks,
  itemActivity,
  itemCast,
  itemFeature,
  itemUses,
  setItemCastCharges,
  setItemCastDetails,
} from "./_ItemActivities";
import { lastChargeCheck } from "./_LastChargeCheck";

/**
 * Wand of Gilding (The Griffon's Saddlebag: Book Two): Enhance Beauty (an action, a living target
 * within 30 feet, 1 hour, free) and Gild (an action, a touched target up to 1 foot across looks like
 * gold for 1 hour, once per dawn). Its 7 charges (1d6 + 1 back at dawn) cast alter self (Change
 * Appearance only), charm person at 2nd level, enthrall or hypnotic pattern (save DC 15), or fuel
 * Silver Tongue: a reaction giving Advantage on the Charisma check or save being made. DDB ships no
 * casts, and its text has lost alter self's name, so the casts are built here and the description
 * is not read for spells. The d20 after the last charge: on a 1 the wand crumbles into dirt.
 */
export default class WandOfGilding extends DDBEnricherData {

  static TONGUE = "Silver Tongue";

  static CASTS = [
    { spell: "Alter Self", charges: 1, note: "Change Appearance only" },
    { spell: "Charm Person", charges: 1, dc: 15, level: 2, note: "as a 2nd-level spell" },
    { spell: "Enthrall", charges: 1, dc: 15 },
    { spell: "Hypnotic Pattern", charges: 1, dc: 15 },
  ];

  override get noDescriptionSpells(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Enhance Beauty",
      activationType: "action",
      activationCondition: "Point the wand at a living creature or plant you can see: it looks more beautiful",
      noConsumeTargets: true,
      noTemplate: true,
      overrideTarget: true,
      targetType: "creature",
      targetCount: 1,
      overrideRange: true,
      rangeType: "ft",
      rangeValue: 30,
      data: {
        duration: { value: "1", units: "hour", special: "", override: true },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity("Gild", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        noConsumeTargets: false,
        addActivityConsume: true,
        data: {
          uses: { spent: 0, max: "1", recovery: [{ period: "dawn", type: "recoverAll", formula: "" }] },
          duration: { value: "1", units: "hour", special: "", override: true },
        },
      }, {
        activationOverride: {
          type: "action",
          value: 1,
          condition: "Touch the wand to a target no larger than 1 foot in any dimension: it looks and feels like gold, at its own weight. A DC 15 Intelligence (Investigation) check reveals the illusion",
        },
        rangeOverride: { override: true, value: null, units: "touch", special: "" },
        targetOverride: { override: true, affects: { type: "creatureOrObject", count: "1", choice: false }, template: {} } as IDDBActivityBuild["targetOverride"],
      }),
      ...WandOfGilding.CASTS.map((cast) => itemCast(cast.spell, cast)),
      ...castFallbacks(WandOfGilding.CASTS.map((cast) => ({ ...cast, condition: ["While holding the wand", cast.note].filter(Boolean).join(", ") }))),
      itemFeature(WandOfGilding.TONGUE, {
        activationType: "reaction",
        charges: "1",
        condition: "While holding the wand, when you make a Charisma check or saving throw: you make it with Advantage",
        effects: true,
      }),
      lastChargeCheck("After spending the last charge; on a 1, the wand crumbles into dirt and is destroyed: remove it manually"),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const description = "Advantage on the Charisma check or saving throw you are making. Remove this effect after that roll.";
    return [
      {
        name: "Wand of Gilding: Silver Tongue",
        activityMatch: WandOfGilding.TONGUE,
        ac5eOnly: true,
        ac5eChanges: [
          helper.ac5eChange("once; ability.cha", 20, "flags.automated-conditions-5e.check.advantage"),
          helper.ac5eChange("once; ability.cha", 20, "flags.automated-conditions-5e.save.advantage"),
        ],
        options: { transfer: false, durationSeconds: 6, description: "Advantage on the Charisma check or saving throw you are making." },
      },
      {
        name: "Wand of Gilding: Silver Tongue",
        activityMatch: WandOfGilding.TONGUE,
        ac5eNever: true,
        changes: [
          helper.abilityCheckRollModeChange("cha", helper.ADVANTAGE),
          helper.abilitySaveRollModeChange("cha", helper.ADVANTAGE),
        ],
        options: { transfer: false, durationSeconds: 6, description },
      },
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, WandOfGilding.CASTS);
    setItemCastDetails(this.data, {
      "Alter Self": { activation: { type: "action", value: 1, condition: "Change Appearance only" } },
    });
    dropCastFallbacks(this, WandOfGilding.CASTS.map((cast) => cast.spell));
  }

  override get override(): IDDBOverrideData {
    return {
      ...itemUses(this, "7", [{ period: "dawn", type: "formula", formula: "1d6 + 1" }]),
      retainActivityUseSpent: ["Gild"],
    };
  }

}
