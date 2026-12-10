import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Charged Gauntlets (Monsters of Drakkenheim): each Unarmed Strike hit while attuned gives a charge,
 * up to 10, all lost on a Long Rest or on rolling Initiative (the Long Rest as a loseAll recovery,
 * Initiative by hand). The pool starts empty and a re-import keeps the count.
 *
 * With at least one charge Unarmed Strikes deal Lightning damage, and with 5 or more they deal an
 * extra 2d6 Lightning and push the target 10 feet: an enchantment on the Unarmed Strike with a
 * profile for each threshold, switched by hand as the charges change. 2 charges cast Shield and 10
 * cast Destructive Wave or Wall of Force (DDB's casts), Destructive Wave at the monk's focus save DC.
 */
export default class ChargedGauntlets extends DDBEnricherData {

  static CHARGE = "Charge Unarmed Strikes";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Gain a Charge",
      activationType: "special",
      activationCondition: "You hit with an Unarmed Strike while attuned to the gauntlets (up to 10 charges); all charges are lost when you take a Long Rest or roll Initiative",
      overrideActivation: true,
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
      removeDamageParts: true,
      noConsumeTargets: false,
      addItemConsume: true,
      // a gain is a negative spend, which dnd5e adds to spent unclamped
      itemConsumeValue: "-min(1, @item.uses.spent)",
      noeffect: true,
      data: {
        duration: instantDuration(),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity(ChargedGauntlets.CHARGE, DDBEnricherData.ACTIVITY_TYPES.ENCHANT, {
        noeffect: false,
        activationType: "special",
        activationCondition: "Enchant your Unarmed Strike: Charged while the gauntlets hold 1 to 4 charges, Overcharged at 5 or more. Remove the enchantment when they're empty",
        data: {
          duration: { value: "", units: "perm", special: "", override: true },
          restrictions: { type: "weapon", allowMagical: true },
        },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    // above Martial Arts' custom die (priority 10)
    const lightning = helper.overrideChange("lightning", 30, "system.damage.base.types");
    return [
      {
        type: "enchant",
        name: "Charged",
        activityMatch: ChargedGauntlets.CHARGE,
        changes: [helper.overrideChange("{} (Charged)", 30, "name"), lightning],
        options: {
          durationSeconds: null,
          expiry: null,
          description: "While the Charged Gauntlets have at least one charge, your Unarmed Strikes deal Lightning damage instead of their normal damage type.",
        },
      },
      {
        type: "enchant",
        name: "Overcharged",
        activityMatch: ChargedGauntlets.CHARGE,
        changes: [
          helper.overrideChange("{} (Overcharged)", 30, "name"),
          lightning,
          helper.unsignedAddChange(
            JSON.stringify({ number: 2, denomination: 6, bonus: "", types: ["lightning"] }),
            20,
            "activities[attack].damage.parts",
          ),
        ],
        options: {
          durationSeconds: null,
          expiry: null,
          description: "While the Charged Gauntlets have 5 or more charges, your Unarmed Strikes deal Lightning damage and an extra 2d6 Lightning damage, and push the target 10 feet away from you on a hit.",
        },
      },
    ];
  }

  override async cleanup(): Promise<void> {
    const activities = (this.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
    for (const activity of Object.values(activities)) {
      if (activity.type !== "cast" || !(activity.name ?? "").startsWith("Destructive Wave")) continue;
      // the monk's focus save DC; a cast's challenge save is a formula
      foundry.utils.setProperty(activity, "spell.challenge", { save: "8 + @prof + @abilities.wis.mod", attack: null, override: true });
    }
  }

  override get override(): IDDBOverrideData {
    return {
      retainUseSpent: true,
      uses: { max: "10", spent: 10, recovery: [{ period: "lr", type: "loseAll", formula: undefined }] },
    };
  }

}
