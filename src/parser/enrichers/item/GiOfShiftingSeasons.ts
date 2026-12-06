import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemFeature } from "./_ItemActivities";

/**
 * Gi of Shifting Seasons (The Griffon's Saddlebag: Book Two): the gi takes on one season at a time,
 * the current season's on attunement, then chosen by 1 minute of silent meditation, or shifted one
 * season forward (Winter, Spring, Summer, Autumn) whenever you spend focus points with an action,
 * bonus action or reaction. Each season is an applied effect of both activities; remove the
 * previous season's effect when changing. Winter: immune to extreme cold, and a creature hit by a
 * Flurry of Blows attack has its speed reduced by 5 feet until the start of your next turn (its own
 * activity; the 15-foot minimum by hand, as a speed formula cannot read the speed it changes).
 * Spring: 1d4 + 4 temporary hit points on the change (its own heal), and Step of the Wind triples
 * your jump and ignores difficult terrain (by hand). Summer: immune to extreme heat, and
 * unarmed strike hits deal 2 extra fire damage (3 outside during the day, by hand). Autumn:
 * Advantage on Constitution saving throws; Patient Defense lets creatures moving within 5 feet
 * provoke opportunity attacks (by hand).
 */
export default class GiOfShiftingSeasons extends DDBEnricherData {

  static MEDITATE = "Change Season";
  static SHIFT = "Shift Season";
  static CHILL = "Winter: Chilling Flurry";
  static RENEWAL = "Spring: Renewal";

  override get activity(): IDDBActivityData {
    return {
      name: GiOfShiftingSeasons.MEDITATE,
      activationType: "minute",
      activationValue: 1,
      activationCondition: "Silent meditation: choose another season and apply its effect, removing the previous season's. When you attune, apply the current season's effect",
      overrideActivation: true,
      noConsumeTargets: true,
      targetType: "self",
      noTemplate: true,
      data: {
        range: { value: null, units: "self", special: "", override: true },
        duration: { value: "", units: "spec", special: "Until the gi changes season", override: true },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(GiOfShiftingSeasons.SHIFT, {
        condition: "You use an action, bonus action or reaction to spend 1 or more focus points: shift one season forward (Winter, Spring, Summer, Autumn), gaining its benefits before or after that action",
        duration: { value: "", units: "spec", special: "Until the gi changes season" },
        effects: true,
      }),
      itemFeature(GiOfShiftingSeasons.CHILL, {
        condition: "Winter: you hit a creature with an attack granted by your Flurry of Blows. Its speed can't drop below 15 feet",
        targetCreature: true,
        rangeSpecial: "The creature hit",
        duration: { value: "", units: "spec", special: "Until the start of your next turn" },
        effects: true,
      }),
      itemActivity(GiOfShiftingSeasons.RENEWAL, DDBEnricherData.ACTIVITY_TYPES.HEAL, {
        data: {
          healing: DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, bonus: "4", types: ["temphp"] }),
          duration: { value: "", units: "inst", special: "", override: true },
        },
      }, {
        activationOverride: { type: "special", value: null, condition: "When the gi changes to Spring" },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const season = (name: string, description: string, extra: Partial<IDDBEffectHint> = {}): IDDBEffectHint => ({
      name: `Gi of Shifting Seasons: ${name}`,
      activitiesMatch: [GiOfShiftingSeasons.MEDITATE, GiOfShiftingSeasons.SHIFT],
      options: {
        transfer: false,
        durationSeconds: null,
        expiry: null,
        description: `${description} Lasts until the gi changes to another season; remove this effect then.`,
      },
      ...extra,
    });
    return [
      season("Winter", "You are immune to the effects of extreme cold. Whenever you hit a creature with an attack granted by your Flurry of Blows, its speed is reduced by 5 feet (to a minimum of 15 feet) until the start of your next turn."),
      season("Spring", "When the gi changes to Spring, you gain 1d4 + 4 temporary hit points. When you use your Step of the Wind, your jump distance is tripled instead of doubled, and you ignore difficult terrain until the end of your turn."),
      season("Summer", "You are immune to the effects of extreme heat. Your unarmed strike hits deal an additional 2 fire damage, or 3 if you are outside during the day.", {
        changes: [helper.ruleBonusChange("damage", "2[fire]", { conditions: helper.UNARMED_FILTER })],
      }),
      season("Autumn", "You have Advantage on Constitution saving throws. When you use your Patient Defense, creatures provoke an opportunity attack from you when they move within 5 feet of you until the start of your next turn.", {
        changes: [helper.advantageAbilitySaveChange("con")],
      }),
      {
        name: "Gi of Shifting Seasons: Winter Chill",
        activityMatch: GiOfShiftingSeasons.CHILL,
        changes: [helper.signedAddChange("-5", 20, "system.attributes.movement.speeds.walk")],
        options: {
          transfer: false,
          durationSeconds: 6,
          expiry: "sourceStart",
          description: "Speed reduced by 5 feet (to a minimum of 15 feet) until the start of the monk's next turn.",
        },
      },
    ];
  }

}
