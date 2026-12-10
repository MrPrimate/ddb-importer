import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemFeature, itemProperty, offMidiHitPath } from "./_ItemActivities";
import { activityRoll } from "../data/ActivityShapes";

/**
 * Festerwood Claymore (The Griffon's Saddlebag: Book One): a +1 greatsword (DDB's). Rolling a 20 on an
 * attack roll with it sends beetles onto the target for its next 1d4 turns (Beetle Swarm: the turns
 * rolled, its Speed halved): it takes 1d6 Piercing damage at the start of each of its turns (Beetle
 * Bites), maximized against a plant, Plant creature or wooden object, which keeps them 4 turns
 * (Beetles: Maximum Damage). The target or a creature within 5 feet can take an action to swat them
 * away (Swat the Beetles).
 */
export default class FesterwoodClaymore extends WeaponProperties {

  static SWARM = "Beetle Swarm";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    return [
      offMidiHitPath(itemProperty(FesterwoodClaymore.SWARM, DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        condition: "You roll a 20 on the d20 for an attack roll with the claymore: beetles latch onto the target for its next 1d4 turns (4 against a plant, Plant creature or wooden object)",
        range: { value: null, units: "spec", special: "The creature hit" },
        data: { roll: activityRoll({ formula: "1d4", name: "Turns" }) } as Partial<I5eActivity>,
      })),
      offMidiHitPath(itemProperty("Beetle Bites", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        condition: "The start of each of the beetle-covered creature's turns",
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, type: "piercing" })],
        range: { value: null, units: "spec", special: "The beetle-covered creature" },
        noeffect: true,
      })),
      offMidiHitPath(itemFeature("Swat the Beetles", {
        activationType: "action",
        condition: "The beetle-covered creature, or a creature within 5 feet of it, swats the beetles away, ending the effect",
      })),
      DDBEnricherData.maximumDamageActivity({
        condition: "The beetles' damage at the start of each turn of a plant, Plant creature or wooden object",
        parameters: { title: "Beetles: Maximum Damage", thisItem: true, damageTypes: ["piercing"] },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (this.stopDefaultActivity) return [];
    return [{
      name: "Festerwood Claymore: Beetles",
      activityMatch: FesterwoodClaymore.SWARM,
      changes: [DDBEnricherData.ChangeHelper.movementMultiplierChange(0.5)],
      // the longest the rolled 1d4 turns can run; end it sooner by hand or with Swat the Beetles
      options: {
        transfer: false,
        durationSeconds: 24,
        expiry: null,
        description: "Beetles bite and hinder the creature: 1d6 Piercing damage at the start of each of its turns and its Speed is halved, for the turns rolled or until swatted away.",
      },
    }];
  }

}
