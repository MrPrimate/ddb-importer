import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import WeaponProperties from "./_WeaponProperties";
import { itemFeature } from "./_ItemActivities";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Weapon of Mooring (The Griffon's Saddlebag: Book One), the "Varies" root and each weapon record
 * (the name hint): dense iron with the Heavy property (DDB's, ensured on the weapon records) and +1
 * (DDB's bonus). A hit on a Large or smaller creature reduces its Speed by 5 feet until the end of
 * its next turn (Moored, on the root too in place of its stray utility).
 */
export default class WeaponOfMooring extends WeaponProperties {

  static MOOR = "Moored";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const moor = itemFeature(WeaponOfMooring.MOOR, {
      condition: "You hit a Large or smaller creature with the weapon",
      targetCreature: true,
      rangeSpecial: "The creature you hit",
      duration: specialDuration("Until the end of its next turn"),
      effects: true,
    });
    // it follows only some hits; midi would otherwise apply it on every one
    foundry.utils.setProperty(moor, "overrides.midiOtherActivityCompatible", false);
    return [moor];
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Weapon of Mooring: Moored",
      activityMatch: WeaponOfMooring.MOOR,
      changes: [DDBEnricherData.ChangeHelper.movementBonusChange("-5")],
      options: {
        transfer: false,
        expiry: "targetEnd",
        description: "Speed reduced by 5 feet until the end of this creature's next turn.",
      },
    }];
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        if (enricher.data.type !== "weapon") return;
        const system = enricher.data.system as { properties?: string[] };
        system.properties = utils.addToProperties(system.properties ?? [], "hvy");
      },
    };
  }

}
