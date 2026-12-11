import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemHeal, itemProperty, itemUses } from "./_ItemActivities";
import { activityDuration, feetRange, instantDuration, targetPatch } from "../data/ActivityShapes";

/**
 * Visage of Delight and Disaster (The Griffon's Saddlebag: Book One): two d10 Bardic Inspiration dice,
 * all back on a Short or Long Rest (item uses), conferred as the Bard feature does: a Bonus Action on a
 * creature within 60 feet. A joyful performance (Delight) gives it Advantage on saves to avoid or end
 * Frightened for 1 minute, and Temporary Hit Points of twice the die when it uses the die (Delight:
 * Temporary Hit Points). A grim one (Disaster) gives Advantage against Charmed for 1 minute, and on a hit
 * with a weapon or an Unarmed Strike it can spend the die for extra Psychic damage of twice the roll
 * (Disaster: Psychic Strike). Both replace DDB's single utility.
 */
export default class VisageOfDelightAndDisaster extends DDBEnricherData {

  static DELIGHT = "Delight";

  static DISASTER = "Disaster";

  static confer(name: string, mood: string): IDDBAdditionalActivity {
    return itemActivity(name, DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
      noeffect: false,
      noConsumeTargets: false,
      addItemConsume: true,
      itemConsumeValue: "1",
      data: {
        duration: activityDuration({ units: "hour", value: "1" }),
      } as Partial<I5eActivity>,
    }, {
      activationOverride: {
        type: "bonus",
        value: 1,
        condition: `Confer one of the mask's d10 Bardic Inspiration dice with a ${mood} performance on a creature that can see or hear you. The die lasts 1 hour; the Advantage 1 minute`,
      },
      rangeOverride: feetRange("60"),
      targetOverride: targetPatch({
        type: "creature",
        count: "1",
        choice: false,
        template: {},
        override: true,
      }) as IDDBActivityBuild["targetOverride"],
    });
  }

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const inst = { duration: instantDuration() } as Partial<I5eActivity>;
    return [
      VisageOfDelightAndDisaster.confer(VisageOfDelightAndDisaster.DELIGHT, "joyful or uplifting"),
      VisageOfDelightAndDisaster.confer(VisageOfDelightAndDisaster.DISASTER, "grim or haunting"),
      itemHeal("Delight: Temporary Hit Points", DDBEnricherData.basicDamagePart({ customFormula: "2 * (1d10)", types: ["temphp"] }), {
        condition: "The creature uses a Delight die: roll the die once and use the roll for both; it gains twice the number rolled",
        range: { value: null, units: "spec", special: "The creature using the die" },
        data: inst,
      }),
      itemProperty("Disaster: Psychic Strike", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        condition: "The creature hits a target with an attack roll using a weapon or an Unarmed Strike and expends the Disaster die: the target takes twice the number rolled",
        damageParts: [DDBEnricherData.basicDamagePart({ customFormula: "2 * (1d10)", types: ["psychic"] })],
        range: { value: null, units: "spec", special: "The target hit" },
        noeffect: true,
        data: inst,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const inspiration = (name: string, condition: string): IDDBEffectHint => ({
      name: `Visage of Delight and Disaster: ${name}`,
      activityMatch: name,
      options: {
        transfer: false,
        durationSeconds: 60,
        description: `For 1 minute, Advantage on saving throws to avoid or end the ${condition} condition.`,
      },
      ac5eChanges: [
        DDBEnricherData.ChangeHelper.ac5eChange(
          `optin; name=${name}; description=A save to avoid or end the ${condition} condition`,
          20,
          "flags.automated-conditions-5e.save.advantage",
        ),
      ],
    });
    // the die lasts an hour, past the minute of Advantage, so it carries its own marker
    const die = (name: string, use: string): IDDBEffectHint => ({
      name: `Visage of Delight and Disaster: ${name} Die`,
      activityMatch: name,
      options: {
        transfer: false,
        durationSeconds: 3600,
        description: `A d10 Bardic Inspiration die from the Visage of Delight and Disaster, lasting 1 hour. ${use}`,
      },
    });
    return [
      inspiration(VisageOfDelightAndDisaster.DELIGHT, "Frightened"),
      die(VisageOfDelightAndDisaster.DELIGHT, "When you use it, you also gain Temporary Hit Points equal to twice the number rolled."),
      inspiration(VisageOfDelightAndDisaster.DISASTER, "Charmed"),
      die(VisageOfDelightAndDisaster.DISASTER, "When you use it after hitting with a weapon or an Unarmed Strike, the target also takes Psychic damage equal to twice the number rolled."),
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "2", [{ period: "sr", type: "recoverAll" }]);
  }

}
