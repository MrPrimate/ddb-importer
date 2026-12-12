import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemActivity, itemUses } from "./_ItemActivities";
import { durationPatch, selfEnchant, weaponRestrictions } from "../data/ActivityShapes";

/**
 * Giantcraft Ambusher (The Griffon's Saddlebag: Book Two): a +1 greataxe (DDB's) that needs a
 * Strength of 15 or higher to wield. Once per dawn its command word enlarges it as a bonus action
 * until the start of your next turn: a self enchantment that gives it the reach property and an
 * extra 2d12 slashing on its attack (in place of DDB's "Restriction:" attack). DDB ships the reach
 * property on the axe at all times; it only has it while enlarged.
 */
export default class GiantcraftAmbusher extends WeaponProperties {

  static ENLARGE = "Enlarge";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity(GiantcraftAmbusher.ENLARGE, DDBEnricherData.ACTIVITY_TYPES.ENCHANT, {
        noeffect: false,
        activationType: "bonus",
        activationCondition: "While holding the axe, speak its command word: it grows to three times its size (its weight doesn't change, and its size imposes no Disadvantage)",
        addItemConsume: true,
        noConsumeTargets: false,
        data: {
          enchant: selfEnchant(),
          restrictions: weaponRestrictions({ allowMagical: true }),
          duration: durationPatch({ units: "spec", value: "", special: "Until the start of your next turn" }),
        },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        type: "enchant",
        name: "Giantcraft Ambusher: Enlarged",
        activityMatch: GiantcraftAmbusher.ENLARGE,
        changes: [
          helper.overrideChange("{} (Enlarged)", 20, "name"),
          helper.addChange("rch", 20, "system.properties"),
          helper.unsignedAddChange(
            JSON.stringify({ number: 2, denomination: 12, bonus: "", types: ["slashing"] }),
            20,
            "activities[attack].damage.parts",
          ),
          helper.overrideChange("Shrink", 20, "activities[enchant].name"),
          // the dawn use is spent enlarging it, not on returning it to its normal size
          helper.overrideChange("[]", 20, "activities[enchant].consumption.targets"),
        ],
        options: {
          transfer: false,
          durationSeconds: 6,
          expiry: "sourceStart",
          description: "The axe is three times its normal size: it has the reach property and deals an extra 2d12 slashing damage to any target it hits. Its size doesn't impose Disadvantage on your attack rolls.",
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      ...itemUses(this, "1", [{ period: "dawn", type: "recoverAll" }]),
      func: ({ enricher }) => {
        const system = enricher.data.system as { properties?: string[]; range?: { value?: number | null } };
        system.properties = (system.properties ?? []).filter((property) => property !== "rch");
        if (system.range) system.range.value = 5;
      },
    };
  }

}
