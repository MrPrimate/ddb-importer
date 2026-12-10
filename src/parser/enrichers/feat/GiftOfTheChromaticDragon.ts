import { utils } from "../../../lib/_module";
import DDBEnricherData from "../data/DDBEnricherData";
import { durationPatch, rangePatch } from "../data/ActivityShapes";

/**
 * Fizban's Gift of the Chromatic Dragon. DDB's two actions carry the activities and are routed
 * here by name, so the effects are built on the feat only. Chromatic Infusion is an enchant on a
 * simple or martial weapon, one enchantment per damage type, adding 1d4 to the weapon's attack
 * damage for a minute; it spends the feat's once per Long Rest use. Reactive Resistance has its
 * own Proficiency Bonus uses on the activity (the feat's single use belongs to Chromatic
 * Infusion), and one resistance effect per damage type for "that instance of damage": DAE's
 * `isDamaged` ends it at the next damage taken, which only midi-qol implements, so without midi
 * it lasts to the end of the current turn.
 */
export default class GiftOfTheChromaticDragon extends DDBEnricherData {

  static DAMAGE_TYPES = ["acid", "cold", "fire", "lightning", "poison"];

  static INFUSION = "Gift of the Chromatic Dragon: Chromatic Infusion";

  static RESISTANCE = "Gift of the Chromatic Dragon: Reactive Resistance";

  override get type(): IDDBActivityType | null {
    if (this.name === GiftOfTheChromaticDragon.INFUSION) return DDBEnricherData.ACTIVITY_TYPES.ENCHANT;
    return null;
  }

  override get activity(): IDDBActivityData | null {
    if (this.name === GiftOfTheChromaticDragon.INFUSION) {
      return {
        name: GiftOfTheChromaticDragon.INFUSION,
        type: DDBEnricherData.ACTIVITY_TYPES.ENCHANT,
        activationType: "bonus",
        targetType: "self",
        noTemplate: true,
        data: {
          range: rangePatch({ units: "touch" }),
          duration: durationPatch({ units: "minute", value: "1" }),
          restrictions: {
            type: "weapon",
            categories: ["simpleM", "simpleR", "martialM", "martialR"],
            allowMagical: true,
          },
        },
      };
    }
    if (this.name === GiftOfTheChromaticDragon.RESISTANCE) {
      return {
        name: GiftOfTheChromaticDragon.RESISTANCE,
        activationType: "reaction",
        activationCondition: "You take acid, cold, fire, lightning or poison damage",
        targetType: "self",
        noConsumeTargets: true,
        addActivityConsume: true,
        data: {
          uses: { spent: 0, max: "@prof", recovery: [{ period: "lr", type: "recoverAll" }] },
        },
      };
    }
    return null;
  }

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    if (this.isAction) return [];
    const infusions: IDDBEffectHint[] = GiftOfTheChromaticDragon.DAMAGE_TYPES.map((damageType) => ({
      type: "enchant",
      name: `Chromatic Infusion: ${utils.capitalize(damageType)}`,
      activityMatch: GiftOfTheChromaticDragon.INFUSION,
      options: {
        durationSeconds: 60,
        description: `The weapon deals an extra 1d4 ${damageType} damage when it hits.`,
      },
      changes: [
        DDBEnricherData.ChangeHelper.overrideChange(`{} [Chromatic Infusion ${utils.capitalize(damageType)}]`, 20, "name"),
        DDBEnricherData.ChangeHelper.unsignedAddChange(
          JSON.stringify({ number: 1, denomination: 4, bonus: "", types: [damageType] }),
          20,
          "activities[attack].damage.parts",
        ),
      ],
    }));
    const resistances: IDDBEffectHint[] = GiftOfTheChromaticDragon.DAMAGE_TYPES.map((damageType) => ({
      name: `Reactive Resistance: ${utils.capitalize(damageType)}`,
      activityMatch: GiftOfTheChromaticDragon.RESISTANCE,
      options: {
        expiry: "turnEnd",
        description: `Resistance to the triggering instance of ${damageType} damage.`,
      },
      daeSpecialDurations: ["isDamaged"],
      changes: [
        DDBEnricherData.ChangeHelper.damageResistanceChange(damageType),
      ],
    }));
    return [...infusions, ...resistances];
  }

}
