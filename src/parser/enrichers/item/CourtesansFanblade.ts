import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemCastSpellName, itemUses, objectFormTransform } from "./_ItemActivities";
import { itemUsesTarget } from "../data/ActivityShapes";

/**
 * Courtesan's Fanblade (The Griffon's Saddlebag: Book Two): a dagger that opens into a paper fan
 * (no action; closing it is a bonus action), which can't attack while open: a self-targeted
 * Transform enchant ("(Fan)", an improvised weapon, its attack hidden). 3 charges regaining 1d3
 * at dawn: with the fan open, an action and a charge cast charm person (DC 13) at 1st level, one more
 * charge per slot level above 1st (the cast scales by the charges spent, up to 3).
 */
export default class CourtesansFanblade extends WeaponProperties {

  get fan(): ReturnType<typeof objectFormTransform> {
    return objectFormTransform({
      form: "Fan",
      activationType: "special",
      condition: "Flick the lever to open the fan (no action); closing it again takes a bonus action",
    });
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [this.fan.activity];
  }

  override get effects(): IDDBEffectHint[] {
    const fan = this.fan.effect;
    return [{
      ...fan,
      // closing the fan takes a bonus action, where opening it takes none
      changes: [...(fan.changes ?? []), DDBEnricherData.ChangeHelper.overrideChange("bonus", 20, "activities[enchant].activation.type")],
    }];
  }

  override async cleanup(): Promise<void> {
    for (const activity of Object.values((this.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {})) {
      if (activity.type !== "cast" || itemCastSpellName(activity) !== "Charm Person") continue;
      activity.uses = { spent: 0, max: "", recovery: [] };
      foundry.utils.setProperty(activity, "consumption", {
        ...activity.consumption,
        targets: [itemUsesTarget("1", "", { scalingMode: "amount", scalingFormula: "1" })],
        scaling: { allowed: true, max: "3" },
      });
      foundry.utils.setProperty(activity, "spell.challenge", { save: "13", attack: null, override: true });
      foundry.utils.setProperty(activity, "spell.level", 1);
      foundry.utils.setProperty(activity, "activation", { type: "action", value: 1, condition: "With the fan exposed, cover your face with it", override: true });
    }
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "3", [{ period: "dawn", type: "formula", formula: "1d3" }]);
  }

}
