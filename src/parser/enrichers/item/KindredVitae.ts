import DDBEnricherData from "../data/DDBEnricherData";
import { itemHeal } from "./_ItemActivities";
import { activityDuration, instantDuration } from "../data/ActivityShapes";

/**
 * Kindred Vitae (Vampire: The Masquerade: Bound by Blood): drinking it raises your Strength by 2 and
 * your Speed by 5 feet for 1 week (DDB's effect, which took the drink's 48 hours, how long the blood
 * keeps; dnd5e gives the applied effect the activity's duration) and gives 2d6 Temporary Hit Points.
 * The year of ignored aging and the year of Disadvantage on saves against being Charmed or Frightened
 * by Undead are described.
 */
export default class KindredVitae extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Drink",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: activityDuration({ units: "day", value: "7" }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemHeal("Increased Vitality", DDBEnricherData.basicDamagePart({ number: 2, denomination: 6, types: ["temphp"] }), {
        condition: "You drink the vitae",
        selfTarget: true,
        data: { duration: instantDuration() },
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      // the spent vial stays at quantity 0 so Increased Vitality is still there after drinking
      spendOwnQuantity: true,
      trackingEffect: false,
      func: ({ enricher }) => {
        for (const effect of enricher.data.effects ?? []) {
          if (effect.transfer) continue;
          foundry.utils.setProperty(effect, "description", "Your Strength score increases by 2 and your Speed by 5 feet for 1 week. You physically ignore the next year of natural aging, and for 1 year you have Disadvantage on saving throws against being Charmed or Frightened by Undead.");
        }
      },
    };
  }

}
