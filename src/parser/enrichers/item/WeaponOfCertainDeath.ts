import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Weapon of Certain Death (Explorer's Guide to Wildemount), one record per weapon: a creature it
 * damages can't regain hit points until the start of the wielder's next turn, as immunity to
 * healing that ends then. A DMG firearm record loads its base firearm's enricher with the effect
 * added (`withFirearm`), keeping its magazine and Reload activities.
 */
export default class WeaponOfCertainDeath extends DDBEnricherData {

  static certainDeath(): IDDBEffectHint {
    return {
      name: "Certain Death",
      changes: [
        DDBEnricherData.ChangeHelper.damageImmunityChange("healing", 30),
      ],
      options: {
        transfer: false,
        expiry: "sourceStart",
        description: "You can't regain hit points until the start of the wielder's next turn.",
      },
    };
  }

  /** The base firearm's enricher with the healing block added. */
  static withFirearm(Firearm: EnricherConstructor): EnricherConstructor {
    // a mixin base must be a plain constructor type; the firearm classes are concrete
    const Base = Firearm as new (...args: ConstructorParameters<EnricherConstructor>) => DDBEnricherData;
    return class CertainDeathFirearm extends Base {

      override get activity(): IDDBActivityData {
        const base = super.activity ?? {};
        return { ...base, data: { ...(base.data ?? {}), duration: { value: "", units: "inst", special: "", override: true } } };
      }

      override get effects(): IDDBEffectHint[] {
        return [...super.effects, WeaponOfCertainDeath.certainDeath()];
      }

    };
  }

  override get activity(): IDDBActivityData {
    return {
      data: {
        duration: { value: "", units: "inst", special: "", override: true },
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [WeaponOfCertainDeath.certainDeath()];
  }

}
