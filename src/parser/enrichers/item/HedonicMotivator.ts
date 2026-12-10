import DDBEnricherData from "../data/DDBEnricherData";
import { itemHeal, itemProperty } from "./_ItemActivities";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Hedonic Motivator (The Griffon's Saddlebag: Book Two): a magic whip with 3 charges, 1d3 back at
 * dusk (DDB's). A bonus action and 1 charge lash a friendly creature within 10 feet, which gains
 * 2d4 + 4 temporary hit points for 1 minute, or adds 1d4 + 2 to one ability check, attack roll or
 * saving throw before the start of your next turn (an applied effect with AC5e and midi opt-ins, spent
 * on the one roll).
 */
export default class HedonicMotivator extends DDBEnricherData {

  static MOTIVATION = "Lash of Motivation";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const lash = {
      activationType: "bonus" as TActivationCost,
      charges: "1",
      range: { value: "10", units: "ft" as TDistanceUnit },
    };
    return [
      itemHeal("Lash of Vigor", DDBEnricherData.basicDamagePart({ number: 2, denomination: 4, bonus: "4", types: ["temphp"] }), {
        ...lash,
        condition: "Lash a friendly creature: it gains the temporary hit points, which last for 1 minute",
      }),
      itemProperty(HedonicMotivator.MOTIVATION, DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        ...lash,
        condition: "Lash a friendly creature: it can add 1d4 + 2 to one ability check, attack roll or saving throw it makes before the start of your next turn",
        data: { duration: specialDuration("Until the start of your next turn") } as Partial<I5eActivity>,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const bonus = "1d4 + 2";
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Hedonic Motivation",
        activityMatch: HedonicMotivator.MOTIVATION,
        // opted into on the one roll; once spent, AC5e deletes the effect. Without AC5e or midi it is a
        // reminder for a situational bonus, as standing bonuses would add to every roll
        ac5eChanges: ["attack", "check", "save"].map((roll) =>
          helper.ac5eChange(`bonus=${bonus}; once; optin; name=Hedonic Motivation`, 20, `flags.automated-conditions-5e.${roll}.bonus`),
        ),
        midiOptionalChanges: [
          {
            name: "hedonicMotivation",
            data: {
              label: "Use Hedonic Motivation?",
              count: "1",
              "attack.all": bonus,
              "check.all": bonus,
              "skill.all": bonus,
              "save.all": bonus,
            },
          },
        ],
        options: {
          transfer: false,
          durationSeconds: 6,
          expiry: "sourceStart",
          description: "Add 1d4 + 2 to one ability check, attack roll or saving throw before the start of the whip wielder's next turn. Delete the effect once you use it.",
        },
      },
    ];
  }

}
