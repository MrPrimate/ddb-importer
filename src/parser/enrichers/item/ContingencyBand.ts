import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import { itemActivity, itemUses } from "./_ItemActivities";
import { activityDuration, instantDuration } from "../data/ActivityShapes";

/**
 * Contingency Band (The Griffon's Saddlebag: Book Two): the ring holds up to 3 consumed healing
 * potions, the item's uses, starting empty (none is stored when found; DDB tracks none). An action
 * submerges it in a potion, which it consumes over 1 minute (a use back). Immediately after you take
 * damage while wearing it, a reaction gives you one stored potion's healing (a use): one heal per
 * potion of healing grade.
 */
export default class ContingencyBand extends DDBEnricherData {

  static POTIONS: [string, number, number, string][] = [
    ["Healing", 2, 4, "2"],
    ["Greater Healing", 4, 4, "4"],
    ["Superior Healing", 8, 4, "8"],
    ["Supreme Healing", 10, 4, "20"],
  ];

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Absorb a Potion",
      activationType: "action",
      activationCondition: "Submerge the ring in a potion of healing or similar healing draft; after 1 minute it consumes the potion and one of its serpents glows (up to 3). Use this once the minute is up, remove the potion from your inventory, and note its grade: each release must match a stored grade (by hand)",
      overrideActivation: true,
      noConsumeTargets: false,
      additionalConsumptionTargets: [{ type: "itemUses", target: "", value: "-1", scaling: { mode: "", formula: "" } }],
      noTemplate: true,
      data: {
        duration: activityDuration({ units: "minute", value: "1" }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return ContingencyBand.POTIONS.map(([grade, number, denomination, bonus]) => {
      const release = itemActivity(`Release Potion of ${grade}`, DDBEnricherData.ACTIVITY_TYPES.HEAL, {
        addItemConsume: true,
        itemConsumeValue: "1",
        noConsumeTargets: false,
        data: {
          healing: DDBEnricherData.basicDamagePart({ number, denomination, bonus, types: ["healing"] }),
          duration: instantDuration(),
        },
      }, {
        activationOverride: { type: "reaction", value: 1, condition: `Immediately after you take damage while wearing the ring: speak its command word and gain the healing of a stored potion of ${grade.toLowerCase()}` },
      });
      // the name stub alone gives Superior and Supreme the same id
      return { ...release, init: { ...release.init!, id: utils.namedIDStub(grade, { prefix: "ddbBand" }) } };
    });
  }

  override get override(): IDDBOverrideData {
    // a found ring holds no potions; a re-import keeps the actor's count (retainUseSpent)
    const uses = itemUses(this, "3");
    return { ...uses, uses: { ...uses.uses, spent: 3 } };
  }

}
