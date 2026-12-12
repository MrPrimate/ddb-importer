import DDBEnricherData from "../data/DDBEnricherData";
import { repeatSave } from "./_SlotFreeActivity";
import { damagePatch } from "../data/ActivityShapes";

const TARGET: I5eActivityTarget = { override: true, affects: { count: "1", type: "creature", choice: false, special: "" }, template: {} };

/**
 * DDB made the word a Constitution save for half. There is no save, and the target's Hit Points pick
 * the outcome, so there is one cast for each: "Cast (125 HP or Fewer)" deals 8d10 Necrotic damage
 * and knocks it Prone, and it repeats a Constitution save at the end of each of its turns to end the
 * condition; "Cast (More Than 125 HP)" deals nothing and drops its Speed to 0 until the start of the
 * caster's next turn.
 */
export default class PowerWordMaim extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast (125 HP or Fewer)",
      data: {
        sort: 1,
        target: TARGET,
        damage: damagePatch({
          parts: [DDBEnricherData.basicDamagePart({ number: 8, denomination: 10, type: "necrotic", scalingMode: "none", scalingNumber: null })],
        }),
      },
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: { name: "Cast (More Than 125 HP)", type: DDBEnricherData.ACTIVITY_TYPES.UTILITY },
        build: { generateTarget: true, targetOverride: TARGET },
        overrides: { data: { sort: 2 } },
      },
      repeatSave("con", "At the end of each of the Prone target's turns; a success ends the condition"),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Power Word Maim: Prone",
        statuses: ["Prone"],
        activityMatch: "Cast (125 HP or Fewer)",
        options: {
          durationSeconds: null,
          expiry: null,
          description: "Your body twists and warps. Repeat the Constitution save at the end of each of your turns, ending the condition on a success.",
        },
        midiChanges: [
          DDBEnricherData.ChangeHelper.overTimeSaveChange({ document: this.data, turn: "end", saveAbility: "con", dc: "@attributes.spell.dc" }),
        ],
      },
      {
        name: "Power Word Maim: Speed 0",
        activityMatch: "Cast (More Than 125 HP)",
        options: {
          durationSeconds: null,
          expiry: "sourceStart",
          description: "Your Speed is 0 until the start of the caster's next turn.",
        },
        changes: [DDBEnricherData.ChangeHelper.movementMultiplierChange("0")],
      },
    ];
  }

}
