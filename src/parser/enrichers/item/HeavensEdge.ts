import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemProperty, weaponRange } from "./_ItemActivities";
import { activityDuration, damagePatch, specialDuration } from "../data/ActivityShapes";

/**
 * Heaven's Edge (The Griffon's Saddlebag: Book Two): a +2 dagger (DDB's) whose hits deal an extra
 * 2d4 radiant damage, 4d4 against a fiend or undead (a second attack for those, as DDB's restricted
 * attack had only 2d4). A 20 on an attack roll against a fiend forces a DC 15 Charisma save: on a
 * failure it is banished as by banishment (no concentration; ends early if you are incapacitated or
 * die within the minute), on a success it is Blinded until the start of your next turn (a utility of its own).
 */
export default class HeavensEdge extends DDBEnricherData {

  static BANISH = "Banishing Strike";
  static RESISTED = "Banishment Resisted";

  override get activity(): IDDBActivityData {
    return {
      data: {
        damage: damagePatch({ includeBase: true, parts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 4, types: ["radiant"] })] }),
      },
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity("Against a Fiend or Undead", DDBEnricherData.ACTIVITY_TYPES.ATTACK, {
        activationType: "action",
        activationCondition: "Attack a fiend or undead",
        data: {
          damage: damagePatch({ includeBase: true, parts: [DDBEnricherData.basicDamagePart({ number: 4, denomination: 4, types: ["radiant"] })] }),
        },
      }, {
        // the dagger's own melee and thrown range, its one target and its weapon attack type
        generateAttack: true,
        generateRange: false,
        generateTarget: false,
      }),
      itemProperty(HeavensEdge.BANISH, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        condition: "When you roll a 20 on an attack roll with the dagger against a fiend",
        save: { ability: ["cha"], dc: "15" },
        range: weaponRange(this),
        data: { duration: activityDuration({ units: "minute", value: "1" }) },
      }),
      // dnd5e's onSave applies an effect on a success as well as a failure, so the success has its own
      itemProperty(HeavensEdge.RESISTED, DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        condition: "When the fiend succeeds on the saving throw against Banishing Strike: it is Blinded until the start of your next turn",
        range: weaponRange(this),
        data: { duration: specialDuration("Until the start of your next turn") },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Heaven's Edge: Banished",
        activityMatch: HeavensEdge.BANISH,
        options: {
          transfer: false,
          durationSeconds: 60,
          description: "Banished as by the banishment spell, without concentration. It ends early if the dagger's wielder becomes incapacitated or dies within the minute.",
        },
      },
      {
        name: "Heaven's Edge: Blinded",
        activityMatch: HeavensEdge.RESISTED,
        statuses: ["Blinded"],
        options: {
          transfer: false,
          durationSeconds: 6,
          expiry: "sourceStart",
          description: "Blinded until the start of the dagger wielder's next turn.",
        },
      },
    ];
  }

}
