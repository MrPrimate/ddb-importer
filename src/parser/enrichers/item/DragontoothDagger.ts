import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import { actionActivation, attackPatch, damagePatch } from "../data/ActivityShapes";

/**
 * Dragontooth Dagger: a +1 dagger dealing an extra 1d6 acid on a hit; against enemies of the Cult
 * of the Dragon (Draconic Potency) the bonus is +2 and the acid 2d6. The parsed attack covers the
 * first; a second attack, "vs Cult Enemy", adds the further +1 and the stronger acid.
 */
export default class DragontoothDagger extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const name = "Attack vs Cult Enemy";
    const parts = [
      DDBEnricherData.basicDamagePart({ customFormula: "1", type: "piercing" }),
      DDBEnricherData.basicDamagePart({ number: 2, denomination: 6, type: "acid" }),
    ];
    return [
      {
        init: { name, type: DDBEnricherData.ACTIVITY_TYPES.ATTACK, id: utils.namedIDStub(name, { prefix: "ddbItem" }) },
        build: {
          generateAttack: true,
          generateDamage: true,
          generateActivation: true,
          generateConsumption: false,
          // the dagger's own reach and 20/60 thrown range
          generateRange: false,
          includeBaseDamage: true,
          damageParts: parts,
          activationOverride: actionActivation("Against an enemy of the Cult of the Dragon"),
          noeffect: true,
        },
        overrides: {
          noConsumeTargets: true,
          noeffect: true,
          allowCritical: true,
          data: {
            attack: attackPatch({ bonus: "1" }),
            damage: damagePatch({ includeBase: true, parts }),
          },
        },
      },
    ];
  }

}
