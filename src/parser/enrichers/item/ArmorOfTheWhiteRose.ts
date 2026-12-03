import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemProperty } from "./_ItemActivities";

/**
 * Armor of the White Rose (Book of Ebon Tides), every armor record: DDB's immunities and
 * vulnerabilities stay. When you hit with a melee attack the target takes an extra 3d6 necrotic and
 * you regain 3d6 hit points; healing past your maximum gives you a level of exhaustion and ends the
 * power until the next dawn (said on both activities, as nothing spends a use until then).
 */
export default class ArmorOfTheWhiteRose extends DDBEnricherData {

  static OVERFLOW = "If this takes you above your hit point maximum, you gain a level of exhaustion and the armor's soul-devouring power ends until the next dawn";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty("Soul-Devouring Strike", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        condition: "When you hit with a melee attack",
        damageParts: [DDBEnricherData.basicDamagePart({ number: 3, denomination: 6, types: ["necrotic"] })],
        noeffect: true,
        data: { duration: { value: "", units: "inst", special: "", override: true } },
      }),
      itemActivity("Devour the Soul", DDBEnricherData.ACTIVITY_TYPES.HEAL, {
        noeffect: true,
        data: {
          healing: DDBEnricherData.basicDamagePart({ number: 3, denomination: 6, types: ["healing"] }),
          duration: { value: "", units: "inst", special: "", override: true },
        },
      }, {
        activationOverride: { type: "special", value: null, condition: `When the soul-devouring strike hits. ${ArmorOfTheWhiteRose.OVERFLOW}` },
      }),
    ];
  }

}
