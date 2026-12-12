import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity } from "./_ItemActivities";
import { damagePatch, permanentDuration, specialDuration, specialRange, targetPatch, templatePatch, weaponRestrictions } from "../data/ActivityShapes";

/**
 * Bug Smashers (The Griffon's Saddlebag: Book One): Unarmed Strikes with the gloves deal Bludgeoning
 * or Piercing damage (Centipede Barbs, an enchantment on the Unarmed Strike adding Piercing). Rolling
 * a 20 on such an attack deals the target 2d6 poison damage, and a DC 13 Constitution save avoids
 * being Poisoned until the start of your next turn (Venomous Strike).
 */
export default class BugSmashers extends DDBEnricherData {

  static VENOM = "Venomous Strike";

  static BARBS = "Centipede Barbs";

  override get clearAutoStatusEffect(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: BugSmashers.VENOM,
      activationType: "special",
      activationCondition: "Immediately after you roll a 20 on the d20 for an attack roll made using an Unarmed Strike with the gloves: the damage applies whatever the save",
      overrideActivation: true,
      noConsumeTargets: true,
      data: {
        range: specialRange("The creature you hit"),
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
        duration: specialDuration("Until the start of your next turn"),
        damage: damagePatch({ onSave: "full" }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity(BugSmashers.BARBS, DDBEnricherData.ACTIVITY_TYPES.ENCHANT, {
        noeffect: false,
        activationType: "special",
        activationCondition: "Enchant your Unarmed Strike while wearing the gloves: it can deal Piercing damage instead of Bludgeoning",
        data: {
          duration: permanentDuration(),
          restrictions: weaponRestrictions({ allowMagical: true }),
        },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Bug Smashers: Poisoned",
        activityMatch: BugSmashers.VENOM,
        statuses: ["Poisoned"],
        options: {
          transfer: false,
          expiry: "sourceStart",
          description: "Poisoned until the start of the glove wearer's next turn.",
        },
      },
      {
        type: "enchant",
        name: BugSmashers.BARBS,
        activityMatch: BugSmashers.BARBS,
        changes: [
          helper.overrideChange("{} (Bug Smashers)", 30, "name"),
          helper.addChange("piercing", 30, "system.damage.base.types"),
        ],
        options: {
          durationSeconds: null,
          expiry: null,
          description: "Your Unarmed Strikes with the Bug Smashers deal Bludgeoning or Piercing damage (your choice).",
        },
      },
    ];
  }

}
