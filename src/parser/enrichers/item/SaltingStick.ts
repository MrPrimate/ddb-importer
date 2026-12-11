import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty } from "./_ItemActivities";
import { lastChargeCheck } from "./_LastChargeCheck";
import { activityTemplate, instantDuration, selfRange } from "../data/ActivityShapes";

/**
 * Salting Stick (D&D Beyond Drops, December 2026): a staff with 6 charges, regaining 1d6 + 1 at dawn.
 * Wounding Salt spends a charge as a Magic action for a 15-foot Cone, DC 15 Dexterity, 4d8 Acid,
 * half on a success. Spending the last charge calls for a d20; on a 1 the stick crumbles into salt.
 * The staff attack stays as the parser builds it; Druidic Focus and Thirst Quencher are text only.
 */
export default class SaltingStick extends DDBEnricherData {

  // the parser's unnamed cone save is replaced by Wounding Salt
  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty("Wounding Salt", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        activationType: "action",
        condition: "Magic action",
        save: { ability: ["dex"], dc: "15" },
        onSave: "half",
        damageParts: [DDBEnricherData.basicDamagePart({ number: 4, denomination: 8, types: ["acid"] })],
        template: activityTemplate({ type: "cone", size: "15" }),
        range: selfRange(),
        charges: "1",
        noeffect: true,
        // the stick works only for someone attuned to it
        requireMagic: true,
        data: {
          duration: instantDuration(),
        },
      }),
      lastChargeCheck("After spending the last charge; on a 1, the stick crumbles into salt and is destroyed (delete it manually)"),
    ];
  }

}
