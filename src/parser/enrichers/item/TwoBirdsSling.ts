import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import { activityRange } from "../data/ActivityShapes";

/**
 * Two-Birds Sling (Mythic Odysseys of Theros): a +1 sling (DDB's modifier). When a ranged attack
 * with it hits, the ammunition can ricochet to a second target within 10 feet of the first, and you
 * make a ranged attack against that target: Ricochet, the sling's attack with that trigger. It
 * defaults to no ammunition, as the first shot's piece bounces on rather than a second being spent.
 */
export default class TwoBirdsSling extends DDBEnricherData {

  static RICOCHET_ID = utils.namedIDStub("Ricochet", { prefix: "ddbItem" });

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: { name: "Ricochet", type: DDBEnricherData.ACTIVITY_TYPES.ATTACK, id: TwoBirdsSling.RICOCHET_ID },
        build: {
          generateAttack: true,
          generateDamage: true,
          generateActivation: true,
          generateConsumption: false,
          includeBaseDamage: true,
          activationOverride: {
            type: "special",
            value: null,
            condition: "When a ranged attack with this sling hits: a second target within 10 feet of the first, with the same ammunition (not spent again)",
          },
          noeffect: true,
        },
        overrides: {
          noConsumeTargets: true,
          noeffect: true,
          allowCritical: true,
          data: {
            attack: { type: { value: "ranged", classification: "weapon" } },
            damage: { includeBase: true, parts: [] },
            // no override: the attack takes the sling's range
            range: activityRange({ units: "", override: false }),
          },
        },
      },
    ];
  }

  override async cleanup(): Promise<void> {
    // dnd5e picks the attack's ammunition from the last choice made for that activity
    foundry.utils.setProperty(this.data, `flags.dnd5e.last.${TwoBirdsSling.RICOCHET_ID}.ammunition`, "");
  }

}
