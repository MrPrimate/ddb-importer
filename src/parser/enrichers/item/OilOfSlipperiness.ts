import DDBEnricherData from "../data/DDBEnricherData";
import { itemCastSpellName, setItemCastCharges, setItemCastDetails } from "./_ItemActivities";
import { actionActivation, activityActivation, activityDuration } from "../data/ActivityShapes";

/**
 * Oil of Slipperiness: one vial either coats a creature over 10 minutes, giving it freedom of
 * movement for 8 hours, or is poured as an action to duplicate grease in a 10-foot square for 8
 * hours. Both casts are read from the description and each spends the vial, so the parse's own
 * application activity is dropped once both are there. DDB ships the 2014 oil's Grease with no
 * limited use, so it would otherwise cast for free; both casts are set to spend the vial.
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
    setItemCastCharges(this.data, [
      { spell: "Freedom of Movement", charges: 1 },
      { spell: "Grease", charges: 1 },
    ]);
    const duration = activityDuration({ units: "hour", value: "8", concentration: false });
    setItemCastDetails(this.data, {
      "Freedom of Movement": {
        activation: activityActivation({
          type: "minute",
          value: 10,
          condition: "Coat one Medium or smaller creature (one more vial per size above Medium)",
        }),
        duration,
      },
      "Grease": {
        activation: actionActivation("Pour the oil on the ground, covering a 10-foot square"),
        duration,
      },
    });
  }

}
