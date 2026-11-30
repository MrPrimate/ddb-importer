import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity } from "./_ItemActivities";

/**
 * Cursed Luckstone (Ghosts of Saltmarsh): once per dawn, Advantage on one ability check of your
 * choice; while cursed, your next two ability checks after that have Disadvantage. With AC5e the
 * Advantage is an opt-in on any check that spends the dawn use. The parsed utility spends it too and
 * offers the Advantage effect on its card, and Curse: Bad Luck offers the Disadvantage. AC5e removes
 * the Advantage after one check and the Disadvantage after two (its usesCount counts down on an
 * applied effect; traced in AC5e's source, not checked live); midi-qol's isCheck and isSkill
 * special durations (through DAE) remove the Advantage after a check; otherwise they come off by
 * hand.
 */
export default class CursedLuckstone extends DDBEnricherData {

  static LUCK = "Call on Luck";

  static CURSE = "Curse: Bad Luck";

  override get activity(): IDDBActivityData {
    return {
      name: CursedLuckstone.LUCK,
      noeffect: false,
      rangeSelf: true,
      targetType: "self",
      data: { duration: { value: "", units: "spec", special: "Until your next ability check", override: true } },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity(CursedLuckstone.CURSE, DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationCondition: "While cursed, after you use the stone's magic",
        noeffect: false,
        data: { duration: { value: "", units: "spec", special: "Your next two ability checks", override: true } },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Cursed Luckstone",
        ac5eOnly: true,
        ac5eChanges: [
          helper.ac5eChange(
            `optin; usesCount=Item.${helper.SELF_IDENTIFIER}; name=Cursed Luckstone; description=Once per dawn, on an ability check of your choice`,
            20,
            "flags.automated-conditions-5e.check.advantage",
          ),
        ],
        options: { transfer: true, durationSeconds: null, expiry: null, description: "Once per dawn, Advantage on one ability check of your choice." },
      },
      {
        name: "Luckstone: Advantage",
        activityMatch: CursedLuckstone.LUCK,
        changes: [helper.ruleAdvantageChange("check")],
        ac5eChanges: [helper.ac5eChange("once; 1", 20, "flags.automated-conditions-5e.check.advantage")],
        daeSpecialDurations: ["isCheck", "isSkill"],
        options: { transfer: false, durationSeconds: null, expiry: null, description: "Advantage on your next ability check. Without AC5e or midi-qol, remove this effect after it." },
      },
      {
        name: "Luckstone: Bad Luck",
        activityMatch: CursedLuckstone.CURSE,
        changes: [helper.ruleDisadvantageChange("check")],
        ac5eChanges: [helper.ac5eChange("usesCount=2; 1", 20, "flags.automated-conditions-5e.check.disadvantage")],
        options: { transfer: false, durationSeconds: null, expiry: null, description: "Disadvantage on your next two ability checks. Without AC5e, remove this effect after the second." },
      },
    ];
  }

}
