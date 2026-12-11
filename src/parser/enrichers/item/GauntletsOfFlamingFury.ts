import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity } from "./_ItemActivities";
import { durationPatch, targetPatch } from "../data/ActivityShapes";

/**
 * Gauntlets of Flaming Fury: a bonus action wreathes one or two melee weapons in your grasp in
 * flames, each dealing an extra 1d6 fire on a hit until you sheathe or let go of either weapon,
 * once per dawn (DDB's item use). DDB carries the 1d6 as a plain damage modifier, which the parser
 * builds as a damage activity; Flaming Fury is an enchantment applied to each chosen weapon, a
 * damage rule scoped to that weapon's own rolls that also makes it magical (a weapon grasped in
 * the gauntlets is treated as magic). Treating an unlit grasped weapon as magical has no hook.
 */
export default class GauntletsOfFlamingFury extends DDBEnricherData {

  static FLAMES = "Flaming Fury";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity(GauntletsOfFlamingFury.FLAMES, DDBEnricherData.ACTIVITY_TYPES.ENCHANT, {
        noConsumeTargets: false,
        addItemConsume: true,
        itemConsumeValue: "1",
        noeffect: false,
        data: {
          enchant: { self: false },
          // one or two weapons; dnd5e shows the count on the card but does not enforce it
          target: targetPatch({ type: "object", count: "2", choice: true, special: "", override: true }),
          restrictions: { type: "weapon", allowMagical: true, categories: ["simpleM", "martialM"] },
          duration: durationPatch({ units: "spec", value: "", special: "Until you sheathe or let go of either weapon" }),
        },
      }, {
        activationOverride: {
          type: "bonus",
          value: 1,
          condition: "While wearing both gauntlets: apply to one or two melee weapons in your grasp; remove when you sheathe or let go of either",
        },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        type: "enchant",
        name: "Flaming",
        activityMatch: GauntletsOfFlamingFury.FLAMES,
        magicalBonus: { makeMagical: true, nameAddition: "Flaming" },
        changes: [helper.ruleBonusChange("damage", "1d6[fire]", { conditions: [helper.WEAPON_ATTACK_FILTER] })],
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: null,
          description: "The weapon is wreathed in magical flames and deals an extra 1d6 fire damage on a hit, until you sheathe or let go of either weapon.",
        },
      },
    ];
  }

}
