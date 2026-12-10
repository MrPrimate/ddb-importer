import DDBEnricherData from "../data/DDBEnricherData";
import type DDBItem from "../../item/DDBItem";
import WeaponProperties from "./_WeaponProperties";
import { itemProperty, offMidiHitPath } from "./_ItemActivities";
import { activityDuration, instantDuration } from "../data/ActivityShapes";

/**
 * Festerwood Masher (The Griffon's Saddlebag: Book One, the maul and warhammer records): a +2 hammer
 * with 3 charges back at dusk (DDB's). On a hit a charge releases acid onto the target: a cumulative
 * -1 penalty to AC for 1 minute (Corrosive Acid, one effect per release), taken by a Huge target only
 * from the second release and a Gargantuan one from the third. Hitting an affected target deals an
 * extra 1d4 Acid damage per -1 (Corroded Hit, scaled to the penalty).
 */
export default class FesterwoodMasher extends WeaponProperties {

  static ACID = "Corrosive Acid";

  get isWeapon(): boolean {
    return ["weapon", "staff"].includes((this.ddbParser as DDBItem | undefined)?.parsingType ?? "");
  }

  // the root record keeps DDB's description-only utility
  override get stopDefaultActivity(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (!this.isWeapon) return [];
    return [
      offMidiHitPath(itemProperty(FesterwoodMasher.ACID, DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        condition: "You hit a target with the hammer: it takes a cumulative -1 penalty to AC for 1 minute. A Huge target takes the penalty only from the second release within the minute, a Gargantuan one from the third",
        charges: "1",
        range: { value: null, units: "spec", special: "The target hit" },
        data: { duration: activityDuration({ units: "minute", value: "1" }) } as Partial<I5eActivity>,
      })),
      offMidiHitPath(itemProperty("Corroded Hit", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        condition: "You hit a target with an AC penalty from the acid: an extra 1d4 Acid damage for each -1 (set the scaling to the penalty)",
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, type: "acid", scalingMode: "whole", scalingNumber: 1 })],
        range: { value: null, units: "spec", special: "The target hit" },
        noeffect: true,
        data: {
          consumption: { targets: [], scaling: { allowed: true, max: "3" } },
          duration: instantDuration(),
        } as Partial<I5eActivity>,
      })),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.isWeapon) return [];
    return [{
      name: "Festerwood Masher: Corroded",
      activityMatch: FesterwoodMasher.ACID,
      changes: [DDBEnricherData.ChangeHelper.addChange("-1", 20, "system.attributes.ac.bonus")],
      options: {
        transfer: false,
        durationSeconds: 60,
        description: "A -1 penalty to AC for 1 minute; each release adds another. Hits from the Festerwood Masher deal an extra 1d4 Acid damage per -1.",
      },
    }];
  }

}
