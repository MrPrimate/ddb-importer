import DDBEnricherData from "../data/DDBEnricherData";
import { setItemCastDetails } from "./_ItemActivities";
import { actionActivation } from "../data/ActivityShapes";

/**
 * Pathfinder's Pebble (Humblewood Tales): DDB's pathfinding utility stands. Commune with Nature, once
 * a day, takes an action of focus rather than the spell's minute, and the use returns at dawn (DDB's
 * cast recovered daily).
 */
export default class PathfindersPebble extends DDBEnricherData {

  override async cleanup(): Promise<void> {
    const data = this.data as { system?: { activities?: Record<string, I5eActivity> } };
    setItemCastDetails(data, {
      "Commune with Nature": {
        activation: actionActivation("While holding the pebble, focus your mind on your surroundings"),
      },
    });
    for (const activity of Object.values(data.system?.activities ?? {})) {
      if (activity.type !== "cast" || !activity.uses?.max) continue;
      foundry.utils.setProperty(activity, "uses.recovery", [{ period: "dawn", type: "recoverAll", formula: "" }]);
    }
  }

}
