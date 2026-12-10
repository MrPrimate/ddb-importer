import DDBEnricherData from "../data/DDBEnricherData";
import { itemCheck, itemFeature, itemHeal, itemProperty, setItemCastDetails } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Grieving Tree (Exploring Eberron), a Dhakaani torture device controlled while attuned and within
 * 120 feet of it. Grab, a Magic action, is a DC 24 Dexterity save for a creature within 20 feet of
 * the tree: on a failure it takes 6d6 piercing and is Stunned until released (no damage on a
 * success). Eviscerate, a Magic action, deals 8d6 piercing to every creature the tree holds, half
 * the total feeding Lingering Life, the tree's pool of 20 to 200 hit points (by hand), which heals a
 * prisoner dropped to 0 hit points 1d4 + 1. Freeing a prisoner is a DC 20 Strength (Athletics) check
 * by a creature within 5 feet, and both take 3d6 piercing whatever the result. Release a Prisoner is
 * a Bonus Action. Answer for Their Crimes casts speak with dead as a Magic action without material
 * components. DDB's parse rolled all three damage dice on Grab.
 */
export default class GrievingTree extends DDBEnricherData {

  // the condition is applied by the enricher's own effect
  override get clearAutoStatusEffect(): boolean {
    return true;
  }

  static GRAB = "Grab";

  static RELEASE = "Release a Prisoner";

  static CONTROL = "While attuned to the tree and within 120 feet of it";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: GrievingTree.GRAB,
      activationType: "action",
      activationCondition: `${GrievingTree.CONTROL}: the tree reaches for a creature within 20 feet of it, capturing it on a failed save`,
      overrideActivation: true,
      targetType: "creature",
      targetCount: "1",
      overrideTarget: true,
      noTemplate: true,
      data: {
        range: { value: null, units: "spec", special: "A creature within 20 feet of the tree", override: true },
        duration: { value: "", units: "spec", special: "Until released from the tree", override: true },
        save: { ability: ["dex"], dc: { calculation: "", formula: "24" } },
        damage: {
          onSave: "none",
          includeBase: false,
          parts: [DDBEnricherData.basicDamagePart({ number: 6, denomination: 6, types: ["piercing"] })],
        },
      } as Partial<I5eActivity>,
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const freeDamage = itemProperty("Freeing Wounds", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
      damageParts: [DDBEnricherData.basicDamagePart({ number: 3, denomination: 6, types: ["piercing"] })],
      condition: "A creature tries to free a prisoner: both it and the prisoner take the damage, whether or not it succeeds",
      targetCount: "2",
      range: { value: null, units: "spec", special: "The rescuer and the prisoner" },
      noeffect: true,
      // any creature can try to free a prisoner, attuned or not
      data: { visibility: { requireMagic: false } } as Partial<I5eActivity>,
    });
    // the rescuer rolls, attuned to the tree or not
    const freeCheck = itemCheck("Free a Prisoner", { ability: "str", skill: "ath", dc: "20", condition: "Target the rescuer before using this. A creature within 5 feet of a prisoner tries to pull it free: on a success the prisoner is freed; either way both take 3d6 piercing (Freeing Wounds)" });
    foundry.utils.setProperty(freeCheck, "overrides.data.visibility.requireMagic", false);
    foundry.utils.setProperty(freeCheck, "overrides.data.range", { value: null, units: "spec", special: "The rescuer, a creature within 5 feet of a prisoner", override: true });
    // dnd5e rolls a check card's button for the tokens targeted at use (else the selected ones)
    foundry.utils.setProperty(freeCheck, "build.targetOverride.affects.special", "The rescuer: target them when using this, or select their token on the card");
    return [
      itemProperty("Eviscerate", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ number: 8, denomination: 6, types: ["piercing"] })],
        activationType: "action",
        condition: `${GrievingTree.CONTROL}: every creature Stunned by the tree; half the total damage dealt is added to the tree's Lingering Life pool (maximum 200)`,
        targetCount: "4",
        range: { value: null, units: "spec", special: "The tree's prisoners" },
        noeffect: true,
      }),
      itemHeal("Lingering Life", DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, bonus: "1", types: ["healing"] }), {
        condition: "An imprisoned creature drops to 0 hit points but is still alive, while the tree's pool has hit points: subtract the amount healed from the pool",
        template: "creature",
        range: { value: null, units: "spec", special: "A prisoner of the tree" },
        data: {
          duration: instantDuration(),
          // the tree heals its prisoners whether or not anyone is attuned to it
          visibility: { requireMagic: false },
        } as Partial<I5eActivity>,
      }),
      freeCheck,
      freeDamage,
      itemFeature(GrievingTree.RELEASE, {
        activationType: "bonus",
        condition: `${GrievingTree.CONTROL}: command the tree to release one of its prisoners, ending its Stunned condition`,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Grieving Tree: Captured",
      activityMatch: GrievingTree.GRAB,
      statuses: ["Stunned"],
      options: { transfer: false, durationSeconds: null, expiry: null, description: "Captured in the Grieving Tree's branches: Stunned until released from the tree." },
    }];
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data as { system?: { activities?: Record<string, I5eActivity> } }, {
      "Speak with Dead": {
        activation: { type: "action", value: 1, condition: "Answer for Their Crimes: the corpse of a creature imprisoned in the tree, compelled to speak truthfully" },
        ignoreProperties: ["material"],
      },
    });
  }

}
