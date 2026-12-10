import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Baleful Talon (The Book of Many Things): +1 (DDB's); when you hit a creature and roll a 19 or 20 on
 * the attack roll, a DC 15 Constitution save against 6d6 necrotic, half on a success; reduced to 0 it
 * turns to dust. The parse's bare "Save" is named and given its trigger.
 */
export default class BalefulTalon extends DDBEnricherData {

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        for (const activity of Object.values((enricher.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {})) {
          if (activity.type !== "save") continue;
          activity.name = "Baleful Flare";
          activity.activation = { type: "special", value: null, condition: "When you hit a creature with a 19 or 20 on the attack roll: reduced to 0 hit points, it turns to dust", override: true } as I5eActivity["activation"];
          foundry.utils.setProperty(activity, "duration", instantDuration());
        }
      },
    };
  }

}
