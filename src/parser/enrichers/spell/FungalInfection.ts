import DDBEnricherData from "../data/DDBEnricherData";
import { repeatSave, slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, activityRoll, activitySave } from "../data/ActivityShapes";

/**
 * Cast is the Constitution save (DDB rolled two fungi's damage with no save): a creature that
 * fails is cursed with the fungus the caster chose, one effect per fungus (midi asks for one; from
 * a 6th-level slot two grow, so apply the second by hand). The Amanita Rotgut and Necrotising
 * Zygomycosis damage, on the failure and then at the end or start of each turn, are slot-free
 * damage rolls growing 1d6 and 1d8 per slot level above 4th (`@spellLevel` in the midi
 * OverTimes, which deal the damage only). Tripping Roll is the d4 a Psilocybin Quickitrippiae
 * creature rolls at the start of each turn. The one repeat save at the end of each of the
 * creature's turns, after its effects trigger, ends every fungus on it, so it is the slot-free
 * Repeat Save rather than an OverTime on each fungus (two fungi would roll two saves).
 */
export default class FungalInfection extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      removeDamageParts: true,
      data: {
        sort: 1,
        save: activitySave({ ability: ["con"], calculation: "spellcasting" }),
        midiProperties: { chooseEffects: true },
      },
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Amanita Rotgut Damage",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "The creature fails the save, then at the end of each of its turns",
        }),
        build: {
          noeffect: true,
          generateDamage: true,
          damageParts: [
            DDBEnricherData.basicDamagePart({ number: 2, denomination: 6, type: "poison", scalingMode: "whole", scalingNumber: 1 }),
          ],
        },
        overrides: { data: { sort: 2 } },
      }),
      slotFreeActivity({
        name: "Necrotising Zygomycosis Damage",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "The creature fails the save, then at the start of each of its turns",
        }),
        build: {
          noeffect: true,
          generateDamage: true,
          damageParts: [
            DDBEnricherData.basicDamagePart({ number: 2, denomination: 8, type: "necrotic", scalingMode: "whole", scalingNumber: 1 }),
          ],
        },
        overrides: { data: { sort: 3 } },
      }),
      slotFreeActivity({
        name: "Tripping Roll",
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "The start of each turn of a Psilocybin Quickitrippiae creature; on a 1 it doesn't move or take actions this turn",
        }),
        build: {
          generateRoll: true,
          rollOverride: activityRoll({ formula: "1d4", name: "Tripping (1: no move or actions)" }),
        },
        overrides: { data: { sort: 4 } },
      }),
      repeatSave("con", "At the end of each of the creature's turns, after the spell's effects trigger; a success ends the effect on it"),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    const repeat = "Repeat the Constitution save at the end of each of your turns, after the spell's effects trigger, ending every fungus on you on a success.";
    const fungus = (name: string, description: string, extra: Partial<IDDBEffectHint> = {}): IDDBEffectHint => ({
      name: `Fungal Infection: ${name}`,
      activityMatch: "Cast",
      ...extra,
      options: {
        expiry: null,
        description: `${description} ${repeat}`,
      },
      midiChanges: extra.midiChanges ?? [],
    });
    return [
      fungus("Amanita Rotgut", "You are Poisoned and take poison damage at the end of each of your turns.", {
        statuses: ["Poisoned"],
        midiChanges: [
          DDBEnricherData.ChangeHelper.overrideChange(
            `turn=end,label=${this.data.name} (End of Turn),damageRoll=(@spellLevel - 2)d6,damageType=poison,killAnim=true`,
            20,
            "flags.midi-qol.OverTime",
          ),
        ],
      }),
      fungus("Necrotising Zygomycosis", "You take necrotic damage at the start of each of your turns.", {
        midiChanges: [
          DDBEnricherData.ChangeHelper.overrideChange(
            `turn=start,label=${this.data.name} (Start of Turn),damageRoll=(@spellLevel - 2)d8,damageType=necrotic,killAnim=true`,
            20,
            "flags.midi-qol.OverTime",
          ),
        ],
      }),
      fungus("Psilocybin Quickitrippiae", "You are tripping: roll a d4 at the start of each of your turns. On a 1 you don't move or take actions this turn."),
      fungus("Paralysing Mucorales", "At the end of each of your turns you are Stunned until the start of your next turn; if you failed the save by 5 or more you are Paralyzed instead."),
      fungus("Raging Henbane", "You are Charmed by the caster and must use your reaction at the start of each of your turns to make one weapon attack against a random creature within your reach or range, other than the caster.", {
        statuses: ["Charmed"],
      }),
      fungus("Veiled Lady", "Your vision darkens to a pinhole: you have disadvantage on Dexterity saving throws, and ranged attacks against you have advantage.", {
        changes: [
          DDBEnricherData.ChangeHelper.disadvantageAbilitySaveChange("dex"),
        ],
        midiChanges: [
          DDBEnricherData.ChangeHelper.customChange("1", 20, "flags.midi-qol.grants.advantage.attack.rwak"),
          DDBEnricherData.ChangeHelper.customChange("1", 20, "flags.midi-qol.grants.advantage.attack.rsak"),
        ],
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange("rwak || rsak", 20, "flags.automated-conditions-5e.grants.attack.advantage"),
        ],
      }),
    ];
  }

}
