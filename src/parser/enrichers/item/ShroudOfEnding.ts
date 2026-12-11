import { DICTIONARY } from "../../../config/_module";
import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemProperty } from "./_ItemActivities";
import { activityDuration, activityRoll, feetRange, limitedUses, specialDuration } from "../data/ActivityShapes";

/**
 * Shroud of Ending (Humblewood Tales): DDB's Blessings of Tyton (+2 AC and saves, poison and disease
 * immunities, Advantage on death saves) and Etherealness once per dusk stand. The attunement save is
 * DDB's DC 12 Constitution save, now on you with nothing spent: a failure ages you 5d10 years and gives
 * Disadvantage on attacks, checks and saves for an hour. Hasten the Sunset is DDB's DC 17 save (6d10
 * years, a curse on a failure), once a week by hand. A save activity has no roll of its own, so the
 * years are inline rolls in the failure effects. Step of the Night's Shadow teleports you up to 500
 * feet into dim light or darkness; Night's Shadow rolls its d6, and on a 1 you mark the step's use spent,
 * which then refuses the step until dusk.
 */
export default class ShroudOfEnding extends DDBEnricherData {

  static ATTUNE = "Attunement Save";
  static HASTEN = "Hasten the Sunset";

  override get activity(): IDDBActivityData {
    return {
      name: ShroudOfEnding.ATTUNE,
      activationType: "special",
      activationCondition: "You attune to the artifact: on a failure you magically age 5d10 years, and die if this takes you beyond your natural lifespan",
      overrideActivation: true,
      noConsumeTargets: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      // made as the creature attunes, so usable before the item is attuned
      requireMagic: false,
      data: {
        uses: limitedUses({ max: "" }),
        duration: activityDuration({ units: "hour", value: "1" }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const hasten = itemProperty(ShroudOfEnding.HASTEN, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
      activationType: "action",
      condition: "While wearing the cloak: a living creature you can see ages 6d10 years on a failure (and is cursed), or one year on a success. It dies if this takes it beyond its natural lifespan. Usable again once a week has passed (restore the use by hand)",
      save: { ability: ["con"], dc: "17", calculation: "" },
      range: feetRange("120"),
      uses: limitedUses({ max: "1", period: "" }),
      data: {
        duration: specialDuration("Until a remove curse spell is cast on the target"),
      },
    });
    foundry.utils.setProperty(hasten, "overrides.data.uses.recovery", []);
    const step = itemFeature("Step of the Night's Shadow", {
      type: DDBEnricherData.ACTIVITY_TYPES.TELEPORT,
      activationType: "action",
      condition: "While wearing the cloak: teleport to an area of dim light or darkness within 500 feet, with one willing creature of your size or smaller within 5 feet. Then roll Night's Shadow: on a 1 mark this use spent, and you can't teleport again until the next dusk",
      range: feetRange("500"),
    });
    foundry.utils.setProperty(step, "overrides.data.uses", { spent: 0, max: "1", recovery: [{ period: "dusk", type: "recoverAll", formula: "" }] });
    // free while the use is there, refused once a 1 has spent it
    foundry.utils.setProperty(step, "overrides.data.consumption", {
      targets: [{ type: "activityUses", target: "", value: "1 - min(1, @activity.uses.value)", scaling: { mode: "", formula: "" } }],
      scaling: { allowed: false, max: "" },
    });
    const roll = itemFeature("Night's Shadow", {
      activationType: "special",
      condition: "After you use Step of the Night's Shadow: on a 1, mark the step's use spent until the next dusk",
      roll: activityRoll({ formula: "1d6", name: "Night's Shadow" }),
    });
    return [hasten, step, roll];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const abilities = DICTIONARY.actor.abilities.map((ability) => ability.value);
    const weakened = [
      helper.disadvantageAttackChange(),
      ...abilities.map((ability) => helper.abilityCheckRollModeChange(ability, helper.DISADVANTAGE)),
      ...abilities.map((ability) => helper.abilitySaveRollModeChange(ability, helper.DISADVANTAGE)),
    ];
    return [
      {
        name: "Shroud of Ending: Sudden Aging",
        activityMatch: ShroudOfEnding.ATTUNE,
        changes: weakened,
        options: { transfer: false, durationSeconds: 3600, description: "You magically age [[/roll 5d10]] years. For the next hour you have Disadvantage on attack rolls, ability checks and saving throws as your body is weakened by your sudden advance in age." },
      },
      {
        name: "Shroud of Ending: Hastened",
        activityMatch: ShroudOfEnding.HASTEN,
        changes: weakened,
        // the curse fails Strength and Dexterity checks outright; without AC5e they keep Disadvantage
        ac5eChanges: [helper.ac5eChange("ability.str || ability.dex", 20, "flags.automated-conditions-5e.check.fail")],
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: null,
          description: "You age [[/roll 6d10]] years. Cursed: you automatically fail Strength and Dexterity checks, and make all other attack rolls, ability checks and saving throws with Disadvantage, until a remove curse spell is cast on you.",
        },
      },
    ];
  }

}
