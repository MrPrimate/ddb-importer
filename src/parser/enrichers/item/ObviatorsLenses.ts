import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemUses } from "./_ItemActivities";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Obviator's Lenses (Acquisitions Incorporated): a bonus action makes them work as eyes of minute
 * seeing or eyes of the eagle until the next dawn (both at rank 4). The parsed utility becomes
 * Choose the Lenses (it spends nothing) and offers each as an effect: Advantage on Perception
 * checks that rely on sight (the eagle) or on Investigation checks within 1 foot (minute seeing), an
 * AC5e opt-in each, and without AC5e the skill's Advantage outright. Focused Strike (rank 4), once
 * per dawn (the item's use): Advantage on a weapon attack roll, and one extra weapon damage die on a
 * hit (by hand).
 */
export default class ObviatorsLenses extends DDBEnricherData {

  static CHOOSE = "Choose the Lenses";

  static STRIKE = "Focused Strike";

  static LENSES = [
    { name: "Eyes of the Eagle", skill: "prc", when: "A Perception check that relies on sight", description: "Advantage on Wisdom (Perception) checks that rely on sight; in clear visibility you can make out details of even extremely distant creatures and objects as small as 2 feet across." },
    { name: "Eyes of Minute Seeing", skill: "inv", when: "An Investigation check on something within 1 foot", description: "Advantage on Intelligence (Investigation) checks made to examine an area or object within 1 foot of the lenses." },
  ];

  override get activity(): IDDBActivityData {
    return {
      name: ObviatorsLenses.CHOOSE,
      noConsumeTargets: true,
      noeffect: false,
      targetType: "self",
      rangeSelf: true,
      data: { duration: specialDuration("Until the next dawn") },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(ObviatorsLenses.STRIKE, {
        charges: "1",
        condition: "Before a weapon attack roll (rank 4); on a hit, roll one additional weapon damage die",
        effects: true,
        duration: { value: "", units: "spec", special: "Your next weapon attack roll" },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const lenses: IDDBEffectHint[] = ObviatorsLenses.LENSES.flatMap(({ name, skill, when, description }) => [
      {
        name: `Obviator's Lenses: ${name}`,
        activityMatch: ObviatorsLenses.CHOOSE,
        ac5eOnly: true,
        ac5eChanges: [helper.ac5eChange(`optin; skill.${skill}; name=${name}; description=${when}`, 20, "flags.automated-conditions-5e.skill.advantage")],
        options: { transfer: false, durationSeconds: null, expiry: null, description },
      },
      {
        name: `Obviator's Lenses: ${name}`,
        activityMatch: ObviatorsLenses.CHOOSE,
        ac5eNever: true,
        changes: [helper.skillRollModeChange(skill, helper.ADVANTAGE)],
        options: { transfer: false, durationSeconds: null, expiry: null, description },
      },
    ]);
    return [
      ...lenses,
      {
        name: ObviatorsLenses.STRIKE,
        activityMatch: ObviatorsLenses.STRIKE,
        changes: [helper.ruleAdvantageChange("attack", { conditions: helper.WEAPON_ATTACK_FILTER })],
        ac5eChanges: [helper.ac5eChange("once; mwak || rwak", 20, "flags.automated-conditions-5e.attack.advantage")],
        daeSpecialDurations: ["1Attack:mwak", "1Attack:rwak"],
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: null,
          description: "Advantage on your next weapon attack roll; if it hits, roll one additional weapon damage die. Without AC5e or midi-qol, remove this effect after the attack.",
        },
      },
    ];
  }

  // the once-per-dawn use the text gives; DDB's live record can leave it out
  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "dawn", type: "recoverAll" }]);
  }

}
