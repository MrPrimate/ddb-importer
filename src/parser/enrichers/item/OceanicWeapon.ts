import DDBEnricherData from "../data/DDBEnricherData";
import { finishOwnUseCasts, itemUses, setItemCastDetails, setItemCastUses } from "./_ItemActivities";
import { actionActivation } from "../data/ActivityShapes";

/**
 * Oceanic Weapon (Tal'Dorei Campaign Setting Reborn), every weapon record ("Oceanic Dagger"): +1 (DDB's),
 * no penalty on ranged weapon attacks underwater (by hand), a 30-foot swimming speed while holding it
 * in front of you with both hands (DDB's effect, always on), and water breathing as an action once per
 * dawn while holding it (its own use, on DDB's item spell or the one read from the description).
 * A DMG firearm record (Oceanic Laser Pistol) loads its base firearm's enricher (`withFirearm`):
 * the magazine takes the item's uses, so water breathing gets a dawn use of its own on the cast.
 */
export default class OceanicWeapon extends DDBEnricherData {

  static CASTS = [{
    spell: "Water Breathing",
    activation: actionActivation("While holding the weapon"),
  }];

  /** The base firearm's enricher with water breathing on the cast's own dawn use. */
  static withFirearm(Firearm: EnricherConstructor): EnricherConstructor {
    // a mixin base must be a plain constructor type; the firearm classes are concrete
    const Base = Firearm as new (...args: ConstructorParameters<EnricherConstructor>) => DDBEnricherData;
    return class OceanicFirearm extends Base {

      // read by _ReloadFirearm.supported: the dawn property is the cast's use, not the item's
      get keepsOwnItemUses(): boolean {
        return false;
      }

      override get override(): IDDBOverrideData | null {
        const base = super.override;
        return base ? { ...base, retainActivityUseSpent: true } : base;
      }

      override async cleanup(): Promise<void> {
        await super.cleanup();
        // only the cast changes: the shots and reloads keep spending the magazine
        const spells = OceanicWeapon.CASTS.map((cast) => cast.spell);
        setItemCastUses(this.data, { limited: spells });
        setItemCastDetails(this.data, Object.fromEntries(OceanicWeapon.CASTS.map(({ spell, ...details }) => [spell, details])));
      }

    };
  }

  override async cleanup(): Promise<void> {
    finishOwnUseCasts(this, OceanicWeapon.CASTS);
  }

  override get override(): IDDBOverrideData {
    return { ...itemUses(this, "1", [{ period: "dawn", type: "recoverAll", formula: "" }]), retainActivityUseSpent: true };
  }
}
