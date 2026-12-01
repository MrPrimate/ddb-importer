import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemFeature } from "./_ItemActivities";

/**
 * The Strixhaven college primers (Strixhaven: A Curriculum of Chaos): 3 charges regaining 1d3 at
 * dawn (DDB's uses). A charge adds 1d4 to one of the college's two skill checks after the d20, a roll
 * spending the charge, and with AC5e an opt-in on those checks that adds the d4 and spends the same
 * charge (as Uncommon Glamerweave); DDB's modifiers made it a permanent +1d4. Studying at the end of a
 * long rest picks a 1st-level spell from the college's two class lists, cast once without a slot
 * before the next long rest while holding the primer: the choice and the casting are by hand, and
 * Cast the Studied Spell tracks the use.
 */
export default abstract class StrixhavenPrimer extends DDBEnricherData {

  /** The college's two skills, each with the ability the text names for it. */
  abstract get skills(): { skill: string; ability: string; label: string }[];

  /** The two class spell lists the study draws on ("cleric or wizard"). */
  abstract get spellLists(): string;

  override get clearAutoEffects(): boolean {
    return true;
  }

  /** A re-import keeps the studied cast spent until the long rest. */
  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: ["Cast the Studied Spell"] };
  }

  get skillLabel(): string {
    return this.skills.map((entry) => entry.label).join(" or ");
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Primer Bonus",
      activationType: "special",
      activationCondition: `When you make ${(/^[AEIOU]/).test(this.skillLabel) ? "an" : "a"} ${this.skillLabel} check while holding the primer, after the d20: add the roll`,
      addItemConsume: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: { value: "", units: "inst", special: "", override: true },
        roll: { prompt: false, visible: true, formula: "1d4", name: "Primer Bonus" },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Study the Primer", {
        activationType: "longRest",
        condition: `At the end of a long rest, choose a 1st-level spell from the ${this.spellLists} spell list`,
      }),
      itemActivity("Cast the Studied Spell", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationCondition: "Tracks the free cast: cast the spell you selected when you studied the primer (add it by hand if you don't have it) once without a spell slot while holding the primer, with Intelligence, Wisdom or Charisma",
        noConsumeTargets: false,
        addActivityConsume: true,
        data: {
          uses: { spent: 0, max: "1", recovery: [{ period: "lr", type: "recoverAll", formula: "" }] },
          duration: { value: "", units: "inst", special: "", override: true },
        },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const name = "Primer Bonus";
    const condition = this.skills.map((entry) => `(skill.${entry.skill} && ability.${entry.ability})`).join(" || ");
    return [{
      name,
      ac5eOnly: true,
      options: {
        transfer: true,
        durationSeconds: null,
        expiry: null,
        description: `Spend a charge to add a d4 to a ${this.skillLabel} check. AC5e offers it before the roll; to choose after seeing the d20, as the primer allows, use the Primer Bonus activity instead.`,
      },
      ac5eChanges: [
        DDBEnricherData.ChangeHelper.ac5eChange(
          `bonus=1d4; usesCount=Item.${DDBEnricherData.ChangeHelper.SELF_IDENTIFIER}; optin; ${condition}; name=${name}`,
          20,
          "flags.automated-conditions-5e.skill.bonus",
        ),
      ],
    }];
  }

}
