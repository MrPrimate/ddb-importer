import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, targetPatch } from "../data/ActivityShapes";

/**
 * The cast makes a willing creature translucent (the marker). At the start of each of its turns it
 * can become incorporeal until the end of that turn, the slot-free Become Incorporeal: advantage on
 * Stealth checks and resistance to bludgeoning, piercing and slashing damage. The text limits it to
 * nonmagical damage, but dnd5e's magical bypass applies to every bludgeoning, piercing and slashing
 * resistance the creature has (a raging ally's too), so it is left out, as on Stoneskin, and the
 * description says it. Ending a turn inside an object shunts it out for the slot-free
 * Shunted, 1d10 force per 5 feet. The extra duration or targets of higher slots are text.
 */
export default class Incorporeality extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        sort: 1,
        target: targetPatch({ type: "willing", count: "1", choice: false, special: "", override: true }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Become Incorporeal",
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "At the start of each of the target's turns (no action required)",
        }),
        build: { generateDamage: false },
        overrides: { data: { sort: 2, flags: { ddbimporter: { joinConcentration: true } } } },
      }),
      slotFreeActivity({
        name: "Shunted",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "The target ends its turn inside an object: 1d10 for every 5 feet it is shunted",
        }),
        build: {
          noeffect: true,
          generateDamage: true,
          damageParts: [
            DDBEnricherData.basicDamagePart({ number: 1, denomination: 10, type: "force", scalingMode: "none", scalingNumber: null }),
          ],
        },
        overrides: { data: { sort: 3 } },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Incorporeality: Translucent",
        activityMatch: "Cast",
        options: {
          description: "At the start of each of your turns you can become incorporeal until the end of that turn (no action required). If you end your turn inside an object you are shunted to the nearest unoccupied space, taking 1d10 force damage for every 5 feet.",
        },
      },
      {
        name: "Incorporeality: Incorporeal",
        activityMatch: "Become Incorporeal",
        options: {
          expiry: "targetEnd",
          description: "Until the end of your turn you have advantage on Stealth checks, resistance to nonmagical bludgeoning, piercing and slashing damage, and can move through other creatures and objects as if they were difficult terrain.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.advantageSkillChange("ste"),
          DDBEnricherData.ChangeHelper.damageResistanceChange("bludgeoning"),
          DDBEnricherData.ChangeHelper.damageResistanceChange("piercing"),
          DDBEnricherData.ChangeHelper.damageResistanceChange("slashing"),
        ],
      },
    ];
  }

}
