import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Drover's Band (Abomination Vaults): once per dawn (DDB's use), a Magic action against a creature
 * you can see within 30 feet with an Intelligence of 3 or less: a DC 13 Wisdom save, or DC 18 if you
 * are a Devil (DDB's two saves, the Devil one now spending the use too); Charmed immunity doesn't
 * protect. On a failure it obeys your telepathic commands for up to 1 hour, 24 hours if it fails by 5
 * or more (by hand).
 */
export default class DroversBand extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Drover's Band: Obeying",
        activityTypesMatch: [DDBEnricherData.ACTIVITY_TYPES.SAVE],
        options: {
          transfer: false,
          durationSeconds: 3600,
          description: "Obeys the band wearer's telepathic commands for up to 1 hour (24 hours if it failed the save by 5 or more). The control ends early if it is given an obviously self-destructive order.",
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        const activities = (enricher.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
        for (const activity of Object.values(activities)) {
          if (activity.type !== "save") continue;
          const devil = activity.save?.dc?.formula === "18";
          activity.name = devil ? "Exert Your Will (Devil)" : "Exert Your Will";
          activity.activation = {
            type: "action",
            value: 1,
            condition: `A creature you can see with an Intelligence score of 3 or less${devil ? ", when you are a Devil" : ""}; immunity to the Charmed condition doesn't protect. It obeys for up to 24 hours instead if it fails by 5 or more, and the control ends early on an obviously self-destructive order`,
            override: true,
          } as I5eActivity["activation"];
          foundry.utils.setProperty(activity, "target.affects", { count: "1", type: "creature", choice: false, special: "" });
          foundry.utils.setProperty(activity, "target.override", true);
          foundry.utils.setProperty(activity, "consumption.targets", [
            { type: "itemUses", target: "", value: "1", scaling: { mode: "", formula: "" } },
          ]);
        }
      },
    };
  }

}
