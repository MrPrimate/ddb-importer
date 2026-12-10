import DDBEnricherData from "../data/DDBEnricherData";
import { dropAutoChanges, itemUses, optinSkillAdvantage } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Cloak of the Stygian Bat, in the Player Pack (150, 2014 rules) and the Campaign Guide (208, 2024
 * rules): Advantage on Perception checks that rely on hearing (DDB's modifier made it every Perception
 * check, so it is an AC5e opt-in instead). Once per long rest (Player Pack) or dawn (Campaign Guide),
 * activating it (an action) gives a fly speed of 30 feet and blindsight 120 feet for a minute, and
 * Advantage on Dexterity saves while in the air (an AC5e opt-in on that effect). The Campaign Guide's
 * DDB modifiers make the fly speed and blindsight permanent, so they are dropped for the activated form.
 */
export default class CloakOfTheStygianBat extends DDBEnricherData {

  static ACTIVATE = "Activate the Cloak";

  override get activity(): IDDBActivityData {
    return {
      name: CloakOfTheStygianBat.ACTIVATE,
      // a character import has no parsed pool, so the parse adds no use to spend
      addItemConsume: true,
      activationType: "action",
      overrideActivation: true,
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: activityDuration({ units: "minute", value: "1" }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Cloak of the Stygian Bat: Bat Form",
        activityMatch: CloakOfTheStygianBat.ACTIVATE,
        options: {
          transfer: false,
          durationSeconds: 60,
          description: "A fly speed of 30 feet and blindsight out to 120 feet, and Advantage on Dexterity saving throws while in the air.",
        },
        changes: [
          helper.upgradeChange("30", 20, "system.attributes.movement.speeds.fly"),
          helper.upgradeChange("120", 20, "system.attributes.senses.ranges.blindsight"),
        ],
        ac5eChanges: [
          helper.ac5eChange("optin; ability.dex; name=Cloak of the Stygian Bat; description=Dexterity saving throw while in the air", 20, "flags.automated-conditions-5e.save.advantage"),
        ],
      },
      ...optinSkillAdvantage(
        "Cloak of the Stygian Bat: Keen Hearing",
        "prc",
        "Perception check that relies on hearing",
        "Advantage on Wisdom (Perception) checks that rely on hearing.",
      ),
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      // DDB sends the item no limited use, so on a character import this is its only use
      ...itemUses(this, "1", [{ period: this.is2014 ? "lr" : "dawn", type: "recoverAll", formula: "" }]),
      func: ({ enricher }) => {
        dropAutoChanges(enricher.data, [
          "system.skills.prc.roll.mode",
          "system.attributes.movement.speeds.fly",
          "system.attributes.senses.ranges.blindsight",
        ]);
        // those were DDB's only changes on the cloak
        enricher.data.effects = (enricher.data.effects ?? []).filter((effect: I5eEffectData) => effect.name !== enricher.data.name
          || ((foundry.utils.getProperty(effect, "system.changes") as unknown[] | undefined) ?? []).length > 0);
      },
    };
  }

}
