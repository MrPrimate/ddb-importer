import DDBEnricherData from "../data/DDBEnricherData";
import { dropAutoChanges, itemFeature, itemUses } from "./_ItemActivities";
import { activityRoll, specialDuration } from "../data/ActivityShapes";

/**
 * Shield of Swans (Book of Ebon Tides): 3 charges regaining 1d3 at dawn. The command word and a charge
 * give a flying speed of 60 feet for 1d4 rounds (you know when it ends); DDB's modifier made the fly
 * speed permanent, so it moves into the applied effect. While holding it you can speak with swans and
 * other aquatic birds.
 */
export default class ShieldOfSwans extends DDBEnricherData {

  static FLIGHT = "Swan Flight";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(ShieldOfSwans.FLIGHT, {
        activationType: "action",
        condition: "Speak the command word: you know when the flight ends; remove the flight effect after the rolled rounds",
        charges: "1",
        duration: specialDuration("1d4 rounds"),
        roll: activityRoll({ formula: "1d4", name: "Rounds of Flight" }),
        effects: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Shield of Swans: Swan Flight",
        activityMatch: ShieldOfSwans.FLIGHT,
        options: { transfer: false, description: "A flying speed of 60 feet for 1d4 rounds." },
        changes: [DDBEnricherData.ChangeHelper.upgradeChange("60", 20, "system.attributes.movement.speeds.fly")],
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      // DDB sends the item no limited use, so on a character import these are its only uses
      ...itemUses(this, "3", [{ period: "dawn", type: "formula", formula: "1d3" }]),
      func: ({ enricher }) => {
        dropAutoChanges(enricher.data, ["system.attributes.movement.speeds.fly"]);
        // the fly speed was DDB's only change on the shield
        enricher.data.effects = (enricher.data.effects ?? []).filter((effect: I5eEffectData) => effect.name !== enricher.data.name
          || ((foundry.utils.getProperty(effect, "system.changes") as unknown[] | undefined) ?? []).length > 0);
      },
    };
  }

}
