import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { damagePatch } from "../data/ActivityShapes";

/**
 * Festerwood Logger (The Griffon's Saddlebag: Book One): a handaxe whose every hit deals an extra 1d4
 * Acid damage (on the weapon's attack, in place of DDB's Restriction attack), maximized against a
 * plant, Plant creature or wooden object (an AC5e maximize rule, and a Maximum Acid Damage macro).
 */
export default class FesterwoodLogger extends WeaponProperties {

  override get activity(): IDDBActivityData {
    if (this.stopDefaultActivity) return { noeffect: true };
    return {
      noeffect: true,
      data: { damage: damagePatch({ parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, type: "acid" })] }) } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    return [
      DDBEnricherData.maximumDamageActivity({
        condition: "When you hit a plant, Plant creature or object made of wood",
        parameters: { title: "Maximum Acid Damage", thisItem: true, damageTypes: ["acid"] },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (this.stopDefaultActivity) return [];
    return [
      DDBEnricherData.maximumDamageEffect({
        name: "Festerwood Logger: Plants",
        description: "The extra Acid damage is maximized against Plant creatures.",
        condition: `${DDBEnricherData.ChangeHelper.ac5eSelfItemCondition()} && opponentActor.creatureType.includes('plant')`,
        addTo: "acid",
      }),
    ];
  }

}
