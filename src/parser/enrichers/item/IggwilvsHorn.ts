import DDBEnricherData from "../data/DDBEnricherData";
import { dropOwnUseCastFallbacks, finishOwnUseCasts, ownUseCastFallbacks } from "./_ItemActivities";

/**
 * Iggwilv's Horn (Descent into the Lost Caverns of Tsojcanth): blow it as an action to cast arms of
 * Hadar, fog cloud, gust of wind or web (DC 13), each once per dawn on its own use (the casts are
 * DDB's item spells or the ones read from the description); a Cast utility per
 * spell, on its own use, stands in when the spell is not in the compendium.
 */
export default class IggwilvsHorn extends DDBEnricherData {

  static CASTS = ["Arms of Hadar", "Fog Cloud", "Gust of Wind", "Web"].map((spell) => ({
    spell,
    dc: 13,
    activation: { type: "action" as const, value: 1, condition: "Blow the horn" },
  }));

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return ownUseCastFallbacks(IggwilvsHorn.CASTS);
  }

  override async cleanup(): Promise<void> {
    finishOwnUseCasts(this, IggwilvsHorn.CASTS);
    dropOwnUseCastFallbacks(this, IggwilvsHorn.CASTS);
  }

  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true };
  }

}
