import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemUses } from "./_ItemActivities";
import { regionPlacer, regionTrigger } from "../data/RegionBuilders";
import { attackPatch, damagePatch, durationPatch, rangePatch } from "../data/ActivityShapes";

/**
 * Four charge-fed properties; DDB carries no charges for the rod. The parser's primary becomes
 * the Sandblast attack. Sandstorm is a 15-foot emanation held with concentration whose region
 * fires the save against a creature that moves in or starts its turn there, never the holder.
 * Sand Summon triples movement costs, which the doubled cost of difficult terrain understates.
 */
export default class HrethiSoulScepter extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.ATTACK;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Sandblast",
      targetType: "creature",
      targetCount: 1,
      activationType: "action",
      addItemConsume: true,
      noTemplate: true,
      flatAttack: "10",
      removeDamageParts: true,
      damageParts: [
        DDBEnricherData.basicDamagePart({ number: 4, denomination: 6, types: ["bludgeoning"] }),
      ],
      data: {
        attack: attackPatch({ ability: "none", type: "ranged", classification: "spell" }),
        damage: damagePatch({ includeBase: false }),
        range: rangePatch({ units: "ft", value: "60", override: true }),
        duration: durationPatch({ units: "inst", value: "", override: true }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      regionPlacer("Sandstorm", {
        template: { type: "radius", size: "15" },
        activationCondition: "Heavily obscured for creatures other than you; ordinary projectiles entering it miss",
        duration: durationPatch({ units: "hour", value: "1", concentration: true }),
        consume: true,
        consumeValue: "5",
        behaviors: [
          DDBEnricherData.BehaviorHelper.activity({
            events: ["tokenEnter", "tokenTurnStart"],
            enterOn: "movement",
            activityName: "Sandstorm Save",
            excludeSelf: true,
          }),
        ],
      }),
      regionTrigger("Sandstorm Save", {
        condition: "Moves into the sandstorm for the first time on its turn or starts its turn there",
        save: { ability: ["con"], dc: "17" },
        damageParts: [
          DDBEnricherData.basicDamagePart({ number: 4, denomination: 10, types: ["bludgeoning"] }),
        ],
        onSave: "half",
      }),
      regionPlacer("Sand Summon", {
        template: { type: "circle", size: "30" },
        range: "60",
        activationCondition: "Creatures spend 3 feet of movement for every 1 foot moved through the area",
        duration: durationPatch({ units: "minute", value: "1" }),
        consume: true,
        consumeValue: "3",
        behaviors: [
          DDBEnricherData.BehaviorHelper.difficultTerrain({ types: ["sand"] }),
        ],
      }),
      itemActivity("Soul of the H'rethi", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationType: "action",
        activationCondition: "Summons a sand elemental (an Earth Elemental confined to sandy terrain) within 30 feet, with concentration for up to 1 hour",
        noConsumeTargets: false,
        addItemConsume: true,
        itemConsumeValue: "3",
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "20", [{ period: "dawn", type: "formula", formula: "2d6 + 8" }]);
  }

}
