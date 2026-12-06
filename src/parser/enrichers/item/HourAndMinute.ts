import DDBEnricherData from "../data/DDBEnricherData";
import { dropAutoChanges, itemFeature, itemProperty, removeItemCasts, weaponRange } from "./_ItemActivities";

/**
 * Hour and Minute (The Griffon's Saddlebag: Book Two): a paired dagger (Hour) and shortsword
 * (Minute), one record each, attuned as one. Holding both gives +1 to attack and damage rolls and +1
 * AC (DDB's). A 20 on an attack roll with Hour subjects the creature to slow until the end of your
 * next turn (an applied effect with the spell's -2 AC and Dexterity saves and half speed); a 20 with
 * Minute gives you haste until the start of your next turn, without the lethargy (an effect on you).
 * The pair's +1 AC is one bonus, so only the dagger's record keeps DDB's AC effect; the +1 to attack
 * and damage stays on each weapon, as DDB has it.
 * Either finds the other's distance and direction, and laid down together they tell the time. DDB's
 * haste cast on both records is replaced by these effects. DDB's unsuffixed group record gets both,
 * without DDB's default utility.
 */
export default class HourAndMinute extends DDBEnricherData {

  static SLOW = "Hour's Slow";
  static HASTE = "Minute's Haste";

  get recordName(): string {
    return this.ddbParser?.originalName ?? this.data.name ?? "";
  }

  /** The dagger's record, or the group record carrying both weapons' text. */
  get hasHour(): boolean {
    return !this.recordName.includes("Shortsword");
  }

  get hasMinute(): boolean {
    return !this.recordName.includes("Dagger");
  }

  // the group record is no weapon, and DDB's utility on it reads the attunement text as a 24-hour use
  override get stopDefaultActivity(): boolean {
    return this.hasHour && this.hasMinute;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      ...(this.hasHour
        ? [itemProperty(HourAndMinute.SLOW, DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
          condition: "When you roll a 20 on an attack roll with Hour against a creature while holding both weapons: it is subjected to the slow spell until the end of your next turn",
          // the group record is no weapon: Hour is a dagger, thrown to 60 feet
          range: this.hasMinute ? { value: "60", units: "ft" as TDistanceUnit } : weaponRange(this),
          data: { duration: { value: "", units: "spec", special: "Until the end of your next turn", override: true } } as Partial<I5eActivity>,
        })]
        : []),
      ...(this.hasMinute
        ? [itemProperty(HourAndMinute.HASTE, DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
          condition: "When you roll a 20 on an attack roll with Minute while holding both weapons: you gain the effect of the haste spell until the start of your next turn, without the lethargy when it ends",
          selfTarget: true,
          data: { duration: { value: "", units: "spec", special: "Until the start of your next turn", override: true } } as Partial<I5eActivity>,
        })]
        : []),
      itemFeature("Locate the Pair", {
        activationType: "action",
        condition: "While holding one weapon: learn the distance and direction of the other, if it is on the same plane of existence",
      }),
      itemFeature("Tell the Time", {
        activationType: "action",
        condition: "Lay both weapons on the ground: they point north, then spin to show the current time, with 12:00 facing north",
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const effects: IDDBEffectHint[] = [];
    if (this.hasHour) {
      effects.push({
        name: "Hour: Slowed",
        activityMatch: HourAndMinute.SLOW,
        changes: [
          helper.signedAddChange("-2", 20, "system.attributes.ac.bonus"),
          helper.signedAddChange("-2", 20, "system.abilities.dex.save.roll.bonus"),
          helper.movementMultiplierChange("0.5", 20),
        ],
        options: {
          transfer: false,
          durationSeconds: 6,
          expiry: "sourceEnd",
          description: "Slowed as by the slow spell until the end of the wielder's next turn: -2 to AC and Dexterity saving throws, half speed, no reactions, and only an action or a bonus action on its turn, with at most one attack.",
        },
      });
    }
    if (this.hasMinute) {
      effects.push({
        name: "Minute: Hasted",
        activityMatch: HourAndMinute.HASTE,
        changes: [
          helper.signedAddChange("2", 20, "system.attributes.ac.bonus"),
          helper.movementMultiplierChange("2", 30),
          helper.advantageAbilitySaveChange("dex"),
        ],
        options: {
          transfer: false,
          durationSeconds: 6,
          expiry: "sourceStart",
          description: "Hasted until the start of your next turn: +2 AC, doubled speed, Advantage on Dexterity saving throws and one extra limited action. No lethargy when it ends.",
        },
      });
    }
    return effects;
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        if (!this.recordName.includes("Shortsword")) return;
        dropAutoChanges(enricher.data, ["system.attributes.ac.bonus"]);
        // the AC was DDB's only change on this record, so its effect is left empty
        enricher.data.effects = (enricher.data.effects ?? []).filter((effect: I5eEffectData) =>
          effect.name !== enricher.data.name || ((foundry.utils.getProperty(effect, "system.changes") as unknown[] | undefined)?.length ?? 0) > 0);
      },
    };
  }

  override async cleanup(): Promise<void> {
    removeItemCasts(this.data, ["Haste"]);
  }

}
