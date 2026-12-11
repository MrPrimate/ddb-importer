import DDBEnricherData from "../data/DDBEnricherData";
import { finishOwnUseCasts } from "./_ItemActivities";
import { actionActivation } from "../data/ActivityShapes";

/**
 * Iggwilv's Horn (Descent into the Lost Caverns of Tsojcanth): blow it as an action to cast arms of
 * Hadar, fog cloud, gust of wind or web (DC 13), each once per dawn on its own use (the casts are
 * DDB's item spells or the ones read from the description).
 */
export default class IggwilvsHorn extends DDBEnricherData {

  static CASTS = ["Arms of Hadar", "Fog Cloud", "Gust of Wind", "Web"].map((spell) => ({
    spell,
    dc: 13,
    activation: actionActivation("Blow the horn"),
  }));

  override async cleanup(): Promise<void> {
    finishOwnUseCasts(this, IggwilvsHorn.CASTS);
  }

  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true };
  }
}
