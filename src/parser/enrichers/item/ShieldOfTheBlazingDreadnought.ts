import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemProperty, itemUses } from "./_ItemActivities";

/**
 * Shield of the Blazing Dreadnought (Bigby Presents: Glory of the Giants): activated as a bonus
 * action once per dawn (the item's use, kept spent across a re-import) for 1 minute, giving immunity
 * to fire damage. While it is active: Cleansing Fire (an action: end one disease or the Blinded,
 * Charmed, Deafened or Poisoned condition on a creature within 30 feet) and Shield Bash (once per
 * turn in place of an attack: a Strength save against 8 + your proficiency bonus + Strength
 * modifier, 3d6 bludgeoning and 3d6 fire and Prone on a failure, half the damage on a success).
 */
export default class ShieldOfTheBlazingDreadnought extends DDBEnricherData {

  static ACTIVATE = "Activate Shield";

  override get activity(): IDDBActivityData {
    return {
      name: ShieldOfTheBlazingDreadnought.ACTIVATE,
      activationType: "bonus",
      addItemConsume: true,
      targetSelf: true,
      data: {
        range: { value: null, units: "self", special: "", override: true },
        duration: { value: "1", units: "minute", special: "", override: true },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Cleansing Fire", {
        activationType: "action",
        condition: "While the shield is active: end one disease or the Blinded, Charmed, Deafened or Poisoned condition on the creature (you can choose yourself)",
        range: { value: "30", units: "ft" },
        targetCreature: true,
      }),
      itemProperty("Shield Bash", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["str"], calculation: "str" },
        damageParts: [
          DDBEnricherData.basicDamagePart({ number: 3, denomination: 6, types: ["bludgeoning"] }),
          DDBEnricherData.basicDamagePart({ number: 3, denomination: 6, types: ["fire"] }),
        ],
        onSave: "half",
        condition: "While the shield is active, once per turn: in place of one attack when you take the Attack action",
        range: { value: "5", units: "ft" },
        data: { duration: { value: "", units: "inst", special: "", override: true } as I5eActivity["duration"] },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Blazing Soul",
        activityMatch: ShieldOfTheBlazingDreadnought.ACTIVATE,
        changes: [DDBEnricherData.ChangeHelper.damageImmunityChange("fire")],
        options: { transfer: false, durationSeconds: 60, description: "Immunity to fire damage while the shield is active." },
      },
      {
        name: "Shield Bash: Prone",
        activityMatch: "Shield Bash",
        statuses: ["Prone"],
        options: { transfer: false, durationSeconds: null, expiry: null },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "dawn", type: "recoverAll", formula: "" }]);
  }

}
