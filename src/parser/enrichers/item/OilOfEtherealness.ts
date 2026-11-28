import DDBEnricherData from "../data/DDBEnricherData";
import { removeItemSpellCasts } from "./_ItemActivities";

/**
 * Oil of Etherealness: the creature it covers is Ethereal for 1 hour. The official item's shape:
 * one "Apply Oil" utility applying the effect to the creature touched, so the Etherealness cast
 * DDB attaches as an item spell (which would target the user) goes.
 */
export default class OilOfEtherealness extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Apply Oil",
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Etherealness",
        statuses: ["Ethereal"],
        options: {
          transfer: false,
          durationSeconds: 3600,
        },
      },
    ];
  }

  override async cleanup(): Promise<void> {
    removeItemSpellCasts(this);
  }

}
