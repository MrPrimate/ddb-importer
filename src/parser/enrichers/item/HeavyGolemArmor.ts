import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemProperty, setItemCastDetails } from "./_ItemActivities";
import { activityRoll, bonusActivation, instantDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Heavy Golem Armor (The Griffon's Saddlebag: Book Two): Strength 19 (DDB's effect) and Medium size
 * while worn. Once per dawn a bonus action gives you haste without concentration (DDB's cast, made a
 * bonus action on yourself that ignores concentration); at the end of each of your turns under it
 * there is a cumulative 20 percent chance the armor overheats (a d100 roll), dealing 1d10 fire
 * damage to you and ending the effect.
 */
export default class HeavyGolemArmor extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Overheat Chance", {
        condition: "At the end of each of your turns under the armor's haste, roll d100: the armor overheats on 20 or lower, then 40 or lower, and so on (cumulative 20 percent per turn)",
        roll: activityRoll({ formula: "1d100", name: "Overheat Chance" }),
      }),
      itemProperty("Overheat", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        condition: "When the armor overheats: you take the damage and the haste ends",
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 10, types: ["fire"] })],
        selfTarget: true,
        noeffect: true,
        data: { duration: instantDuration() } as Partial<I5eActivity>,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        noCreate: true,
        changes: [DDBEnricherData.ChangeHelper.overrideChange("med", 20, "system.traits.size")],
      },
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      Haste: {
        activation: bonusActivation("Speak the command word: the armor moves more rapidly"),
        ignoreProperties: ["concentration"],
        range: { value: "", units: "self" },
        target: targetPatch({
          type: "self",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
        }),
      },
    });
  }

}
