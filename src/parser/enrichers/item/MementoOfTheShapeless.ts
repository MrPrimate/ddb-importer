import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemActivity, itemFeature, itemProperty, offMidiHitPath } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Memento of the Shapeless (The Griffon's Saddlebag: Book One): a +2 weapon (DDB's) that reshapes into
 * any proficient Melee weapon without Heavy or Reach (DDB's variants). On a hit you can grapple with it,
 * a DC 13 Strength save (Pseudopod Grapple). Pseuperpod: a Magic action melee attack against a creature
 * within 30 feet ignoring Half and Three-Quarters Cover for 6d8 Bludgeoning damage, once per 12 hours
 * (its own use, reset by hand), with a DC 15 grapple that pulls the target closer (Pseuperpod Grapple),
 * keeping it Grappled on a failure by 5 or more (Pseuperpod: Failed by 5).
 */
export default class MementoOfTheShapeless extends WeaponProperties {

  static GRAPPLE = "Pseudopod Grapple";

  static PSEUPERPOD_GRAPPLE = "Pseuperpod Grapple";

  static FAILED_BY_FIVE = "Pseuperpod: Failed by 5";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    return [
      offMidiHitPath(itemProperty(MementoOfTheShapeless.GRAPPLE, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        condition: "You hit a creature with the weapon and attempt to grapple it (no action required). Until the grapple ends you can't attack or grapple another creature with the weapon; releasing the weapon ends it",
        save: { ability: ["str"], formula: "13" },
        range: { value: null, units: "spec", special: "The creature hit" },
        data: { duration: { value: "", units: "spec", special: "Until the grapple ends", override: true } },
      })),
      itemActivity("Pseuperpod", DDBEnricherData.ACTIVITY_TYPES.ATTACK, {
        noConsumeTargets: false,
        addActivityConsume: true,
        data: {
          // includeBase false skips dnd5e's magic bonus, so the part carries the weapon's +2
          damage: { includeBase: false, parts: [DDBEnricherData.basicDamagePart({ number: 6, denomination: 8, bonus: "2", type: "bludgeoning" })] },
          range: { value: "30", units: "ft", special: "", override: true },
          uses: { spent: 0, max: "1", recovery: [] },
          visibility: { requireMagic: true },
        } as Partial<I5eActivity>,
      }, {
        generateAttack: true,
        generateRange: false,
        generateTarget: false,
        activationOverride: {
          type: "action",
          value: 1,
          condition: "A melee attack roll against a creature within 30 feet, ignoring Half and Three-Quarters Cover. Usable again once 12 hours have passed (reset its use by hand)",
        },
      }),
      offMidiHitPath(itemProperty(MementoOfTheShapeless.PSEUPERPOD_GRAPPLE, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        condition: "You attempt to grapple the target of Pseuperpod: on a failure it is pulled up to 15 feet closer and released, or, failing by 5 or more, up to 30 feet closer and stays Grappled",
        save: { ability: ["str"], formula: "15" },
        range: { value: "30", units: "ft" },
        noeffect: true,
        data: { duration: instantDuration() },
      })),
      offMidiHitPath(itemFeature(MementoOfTheShapeless.FAILED_BY_FIVE, {
        condition: "The target of Pseuperpod Grapple failed its save by 5 or more: it is pulled up to 30 feet closer and stays Grappled",
        targetCreature: true,
        rangeSpecial: "The creature that failed",
        duration: { value: "", units: "spec", special: "Until the grapple ends" },
        effects: true,
      })),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (this.stopDefaultActivity) return [];
    return [
      {
        name: "Memento of the Shapeless: Grappled",
        activityMatch: MementoOfTheShapeless.GRAPPLE,
        statuses: ["Grappled"],
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: null,
          description: "Grappled by the weapon's pseudopod until the grapple ends or the wielder releases the weapon.",
        },
      },
      {
        name: "Memento of the Shapeless: Pulled and Grappled",
        activityMatch: MementoOfTheShapeless.FAILED_BY_FIVE,
        statuses: ["Grappled"],
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: null,
          description: "Failed the save by 5 or more: pulled up to 30 feet closer and Grappled by the weapon.",
        },
      },
    ];
  }

  // the Pseuperpod's own use is spent and restored by hand
  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true };
  }

}
