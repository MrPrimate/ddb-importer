import DDBEnricherData from "../data/DDBEnricherData";
import { dropAutoChanges, itemActivity, itemProperty, itemUses } from "./_ItemActivities";

/**
 * Wraps of the Restless (The Griffon's Saddlebag: Book Two): resistance to necrotic damage (DDB's;
 * its +7 to every melee spell attack is the wrapping's own attack bonus, dropped). When you take the
 * Attack action, a bonus action lashes a wrapping at a target within 10 feet (Lash Out: a melee spell
 * attack at +7, 1d8 necrotic). Its 3 charges (1d3 back at dawn, the text's) blast sand in a 15-foot cone
 * (Sand Blast: an action, a DC 15 Constitution save, 1d6 bludgeoning and 2d8 necrotic per charge spent
 * and Blinded until the start of your next turn, half damage only on a success). The curse gives
 * Disadvantage on attacks against undead and on saves against their spells and abilities (AC5e), and
 * Hit Dice rolled twice taking the lower (text).
 */
export default class WrapsOfTheRestless extends DDBEnricherData {

  static BLAST = "Sand Blast";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get clearAutoStatusEffect(): boolean {
    return true;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const lash = [DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, type: "necrotic" })];
    return [
      itemActivity("Lash Out", DDBEnricherData.ACTIVITY_TYPES.ATTACK, {
        allowCritical: true,
        data: {
          attack: { ability: "none", bonus: "7", flat: true, type: { value: "melee", classification: "spell" } },
          damage: { includeBase: false, parts: lash },
          duration: { value: "", units: "inst", special: "", override: true },
          // the wraps' own attack, not a weapon attack, so it needs attunement like the rest
          visibility: { requireMagic: true } as I5eActivity["visibility"],
        },
      }, {
        generateAttack: true,
        generateDamage: true,
        damageParts: lash,
        activationOverride: {
          type: "bonus",
          value: 1,
          condition: "When you take the Attack action while wearing the wraps, immediately before or after one of your attacks: a piece of the wrapping lashes out",
        },
        rangeOverride: { override: true, value: "10", units: "ft", special: "" },
        targetOverride: { override: true, affects: { count: "1", type: "creature", choice: false }, template: {} } as IDDBActivityBuild["targetOverride"],
      }),
      itemProperty(WrapsOfTheRestless.BLAST, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["con"], formula: "15" },
        damageParts: [
          DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, type: "bludgeoning", scalingMode: "whole", scalingNumber: 1 }),
          DDBEnricherData.basicDamagePart({ number: 2, denomination: 8, type: "necrotic", scalingMode: "whole", scalingNumber: 2 }),
        ],
        onSave: "half",
        activationType: "action",
        charges: "1",
        scalingMax: "@item.uses.value",
        condition: "Hold out your hand and expend 1 or more charges: the damage is per charge spent",
        template: { type: "cone", size: "15", count: "1" },
        range: { value: null, units: "self" },
        data: { duration: { value: "", units: "inst", special: "", override: true } },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const undead = "opponentActor.creatureType.includes('undead')";
    // a save with no originating activity falls back to the user's target as the opponent
    const undeadSource = `hasSave && ${undead}`;
    return [
      {
        name: "Status: Blinded",
        activityMatch: WrapsOfTheRestless.BLAST,
        statuses: ["Blinded"],
        options: { transfer: false, expiry: "sourceStart", description: "Blinded until the start of the wraps wearer's next turn." },
      },
      {
        name: "Wraps of the Restless: Curse",
        ac5eChanges: [
          helper.ac5eChange(undead, 20, "flags.automated-conditions-5e.attack.disadvantage"),
          helper.ac5eChange(undeadSource, 20, "flags.automated-conditions-5e.save.disadvantage"),
        ],
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "Cursed: you have Disadvantage on attack rolls against undead and on saving throws against their spells and special abilities, and when you roll Hit Dice to regain hit points you roll each die twice and use the lower result. Only remove curse or similar magic lets you doff the wraps.",
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      ...itemUses(this, "3", [{ period: "dawn", type: "formula", formula: "1d3" }]),
      // DDB reads the wrapping's +7 attack bonus as a bonus to every melee spell attack
      func: ({ enricher }) => dropAutoChanges(enricher.data, ["system.rolls.attack.msak.bonus"]),
    };
  }

}
