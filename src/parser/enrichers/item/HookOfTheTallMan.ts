import DDBEnricherData from "../data/DDBEnricherData";
import CrookedMoonRelic from "./_CrookedMoonRelic";
import { itemProperty, setItemCastDetails, setItemCastUses } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Hook of the Tall Man (The Crooked Moon Part One), a relic war pick whose +1 to +3 is DDB's magic
 * bonus.
 *
 * - Snare (all): the Topple mastery on a hit beside another mastery, a Constitution save against
 *   8 + Strength modifier + Proficiency Bonus or Prone.
 * - Fey Haunt's Stride (all): DDB's Misty Step cast, two uses back on rolling Initiative, then
 *   Advantage on the next Stealth check before the end of your next turn (described).
 * - Strike from Shadows (Very Rare+): 2d6 Piercing on the first attack of a turn begun Invisible.
 * - Hunter's Hook and Terrifying Stride (Legendary): 2d6 Psychic and Speed 0 on an Opportunity
 *   Attack hit; after the Misty Step, a DC 19 Wisdom save or Frightened until the end of your next
 *   turn (DDB's parsed "Save", renamed).
 */
export default class HookOfTheTallMan extends CrookedMoonRelic {

  static SNARE = "Snare (Topple)";

  static HUNTER = "Hunter's Hook";

  static STRIDE = "Terrifying Stride";

  get relicKey(): string {
    return "ddbHookOfTheTallMan";
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get activity(): IDDBActivityData {
    return { noeffect: true };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const instant = { duration: instantDuration() } as Partial<I5eActivity>;
    const activities: IDDBAdditionalActivity[] = [
      itemProperty(HookOfTheTallMan.SNARE, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["con"], calculation: "str" },
        condition: "When you hit a creature with the hook: the Topple mastery, in addition to another mastery property you use with it",
        range: { value: null, units: "spec", special: "The creature hit" },
        data: instant,
      }),
    ];
    if (this.veryRare) {
      activities.push(itemProperty("Strike from Shadows", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 6, types: ["piercing"] })],
        condition: "You started your turn Invisible: Advantage on your first attack this turn, and this damage if it hits",
        range: { value: null, units: "spec", special: "The creature hit" },
        noeffect: true,
        data: instant,
      }));
    }
    if (this.legendary) {
      activities.push(
        itemProperty(HookOfTheTallMan.HUNTER, DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
          damageParts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 6, types: ["psychic"] })],
          condition: "You hit with an Opportunity Attack made with the hook",
          range: { value: null, units: "spec", special: "The creature hit" },
          data: instant,
        }),
        itemProperty(HookOfTheTallMan.STRIDE, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
          save: { ability: ["wis"], formula: "19" },
          condition: "Immediately after you use Fey Haunt's Stride: a creature within 20 feet",
          range: { value: "20", units: "ft" },
          data: instant,
        }),
      );
    }
    return activities;
  }

  override get effects(): IDDBEffectHint[] {
    const effects: IDDBEffectHint[] = [
      {
        name: "Toppled",
        activityMatch: HookOfTheTallMan.SNARE,
        statuses: ["Prone"],
        options: { transfer: false, durationSeconds: null, expiry: null },
      },
    ];
    if (this.legendary) {
      effects.push(
        {
          name: HookOfTheTallMan.HUNTER,
          activityMatch: HookOfTheTallMan.HUNTER,
          options: {
            transfer: false,
            // the end of the turn the Opportunity Attack is made in, whoever's it is
            expiry: "turnEnd",
            description: "Speed 0 until the end of the turn.",
          },
          changes: DDBEnricherData.ChangeHelper.speedCapChanges(0),
        },
        {
          name: HookOfTheTallMan.STRIDE,
          activityMatch: HookOfTheTallMan.STRIDE,
          statuses: ["Frightened"],
          options: {
            transfer: false,
            durationSeconds: null,
            expiry: "sourceEnd",
            description: "Frightened until the end of the hook wielder's next turn, and can't take the Disengage action.",
          },
        },
      );
    }
    return effects;
  }

  override get override(): IDDBOverrideData {
    return this.rootOverride;
  }

  override async cleanup(): Promise<void> {
    setItemCastUses(this.data, { limited: ["Misty Step"], period: "initiative", max: "2" });
    setItemCastDetails(this.data, {
      "Misty Step": {
        activation: { type: "bonus", value: 1, condition: "You then have Advantage on your next Dexterity (Stealth) check made before the end of your next turn" },
      },
    });
  }

}
