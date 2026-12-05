import DDBEnricherData from "../data/DDBEnricherData";
import { itemCastSpellName, setItemCastDetails } from "./_ItemActivities";

/**
 * Oil of Slipperiness: one vial either coats a creature over 10 minutes, giving it freedom of
 * movement for 8 hours, or is poured as an action to duplicate grease in a 10-foot square for 8
 * hours. Both casts are read from the description and each spends the vial, so the parse's own
 * application activity is dropped once both are there.
 */
export default class OilOfSlipperiness extends DDBEnricherData {

  override async cleanup(): Promise<void> {
    const activities = (this.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
    const casts = Object.values(activities)
      .filter((activity) => activity.type === "cast")
      .map((activity) => itemCastSpellName(activity));
    if (["Freedom of Movement", "Grease"].every((spell) => casts.includes(spell))) {
      for (const [id, activity] of Object.entries(activities)) {
        if (activity.type !== "cast") delete activities[id];
      }
    }
    const duration = { value: "8", units: "hour" as const, special: "", concentration: false };
    setItemCastDetails(this.data, {
      "Freedom of Movement": {
        activation: { type: "minute", value: 10, condition: "Coat one Medium or smaller creature (one more vial per size above Medium)" },
        duration,
      },
      "Grease": {
        activation: { type: "action", value: 1, condition: "Pour the oil on the ground, covering a 10-foot square" },
        duration,
      },
    });
  }

}
