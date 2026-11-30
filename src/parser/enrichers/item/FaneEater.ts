import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty } from "./_ItemActivities";

/**
 * Fane-Eater: a +3 battleaxe (DDB's modifier). On a 20 on the attack roll the creature takes an
 * extra 2d8 necrotic, which the parser makes the attack's critical bonus (with the
 * natural-twenty-damage-as-critical setting on, the default; off, it is a "Restriction:" damage
 * roll; as a critical bonus it also lands on an expanded critical range, such as a Champion's 19),
 * and you regain hit points equal to the necrotic damage taken: Devour Life heals 0 plus
 * the amount entered as the situational bonus, as no formula knows the damage after resistances.
 */
export default class FaneEater extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const heal = itemProperty("Devour Life", DDBEnricherData.ACTIVITY_TYPES.HEAL, {
      condition: "After a 20 on the attack roll: regain hit points equal to the necrotic damage the creature took (enter it as the situational bonus)",
      selfTarget: true,
      noeffect: true,
    });
    return [{
      ...heal,
      build: {
        ...heal.build,
        generateHealing: true,
        healingPart: DDBEnricherData.basicDamagePart({ customFormula: "0", types: ["healing"] }),
      },
    }];
  }

}
