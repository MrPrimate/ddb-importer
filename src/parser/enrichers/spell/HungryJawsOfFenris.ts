import DDBEnricherData from "../data/DDBEnricherData";
import { SELF_RANGE, SELF_TARGET, slotFreeActivity } from "./_SlotFreeActivity";
import { actionActivation, activityActivation, attackPatch, rangePatch } from "../data/ActivityShapes";

/**
 * The cast is the Magic action that turns the caster's mouth into a maw (no speech or Verbal
 * components). DDB made it the bite and rolled the swallowed damage with it. The slot-free Bite is
 * the melee spell attack, 4d10 plus the spellcasting modifier Piercing and 1d12 more per slot
 * level above 6th, grappling on a hit (joining the concentration, as Swallow does). Swallow takes a creature the caster already grapples
 * (Blinded and Restrained, joining the concentration so the spell's end frees it), and Swallowed
 * Damage is the 3d12 Force at the start of each of the caster's turns. The swallowed creature's
 * save to escape names no ability, so it is text.
 */
export default class HungryJawsOfFenris extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      removeDamageParts: true,
      data: { sort: 1, target: SELF_TARGET, range: SELF_RANGE },
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Bite",
        type: DDBEnricherData.ACTIVITY_TYPES.ATTACK,
        activation: actionActivation(),
        build: {
          generateAttack: true,
          generateDamage: true,
          damageParts: [
            DDBEnricherData.basicDamagePart({ number: 4, denomination: 10, bonus: "@mod", type: "piercing", scalingMode: "none", scalingNumber: null }),
            DDBEnricherData.basicDamagePart({ customFormula: "(@scaling.increase)d12", type: "piercing", scalingMode: "none", scalingNumber: null }),
          ],
          generateRange: true,
          rangeOverride: rangePatch({ units: "touch", override: true }),
        },
        overrides: {
          data: {
            sort: 2,
            attack: attackPatch({ ability: "spellcasting", type: "melee", classification: "spell" }),
            // the grapple ends with the spell
            flags: { ddbimporter: { joinConcentration: true } },
          },
        },
      }),
      slotFreeActivity({
        name: "Swallow",
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "You bite a creature you already grapple and swallow it, ending the grapple; only one creature at a time",
        }),
        build: { generateDamage: false },
        overrides: { data: { sort: 3, flags: { ddbimporter: { joinConcentration: true } } } },
      }),
      slotFreeActivity({
        name: "Swallowed Damage",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "At the start of each of your turns, to the swallowed creature",
        }),
        build: {
          noeffect: true,
          generateDamage: true,
          damageParts: [DDBEnricherData.basicDamagePart({ number: 3, denomination: 12, type: "force", scalingMode: "none", scalingNumber: null })],
        },
        overrides: { data: { sort: 4 } },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Hungry Jaws of Fenris: Grappled",
        activityMatch: "Bite",
        statuses: ["Grappled"],
        options: {
          durationSeconds: null,
          expiry: null,
          description: "You are Grappled by the caster's jaws (escape DC equals the caster's spell save DC). A second bite can swallow you.",
        },
      },
      {
        name: "Hungry Jaws of Fenris: Swallowed",
        activityMatch: "Swallow",
        statuses: ["Blinded", "Restrained"],
        options: {
          durationSeconds: null,
          expiry: null,
          description: "You are swallowed into a pocket dimension: Blinded and Restrained, with Total Cover against everything outside it, taking 3d12 Force damage at the start of each of the caster's turns. At the end of each of your turns you can make a save; on a success, or when the spell ends, you are vomited out.",
        },
      },
    ];
  }

}
