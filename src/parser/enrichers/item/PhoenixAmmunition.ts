import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import { itemFeature } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Phoenix Ammunition (The Griffon's Saddlebag: Book One): +1 ammunition (DDB's) that deals Fire damage
 * instead of Piercing on a hit (by hand: ammunition can't change a weapon's damage type) and reappears
 * in its container at the start of your next turn. A Bonus Action sets it ablaze (Set Ablaze): fired
 * that turn it deals an extra 1d6 Fire damage (Blazing Shot, in place of DDB's always-on ammunition
 * die) and turns to ash. It is Returning, as it reappears in its container.
 */
export default class PhoenixAmmunition extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Blazing Shot",
      activationType: "special",
      activationCondition: "You hit with the ammunition the turn you set it ablaze. Fired more than 30 feet away, it turns to ash before reaching the target",
      overrideActivation: true,
      noConsumeTargets: true,
      targetType: "creature",
      targetCount: "1",
      noTemplate: true,
      overrideTarget: true,
      data: {
        range: { value: null, units: "spec", special: "The creature hit", override: true },
        damage: { parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, type: "fire" })] },
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Set Ablaze", {
        activationType: "bonus",
        condition: "Speak a command word before firing the ammunition: fired this turn, it deals an extra 1d6 Fire damage (Blazing Shot) and turns to ash, reappearing in its container at once. Fired unlit, it returns only at the start of your next turn, so it can't be fired again this turn",
      }),
    ];
  }

  // it reappears in its container after the hit, so firing must not spend the only piece
  override get override(): IDDBOverrideData {
    return {
      removeDamage: true,
      func: ({ enricher }) => {
        const system = enricher.data.system as { properties?: string[] };
        system.properties = utils.addToProperties(system.properties ?? [], "ret");
      },
    };
  }

}
