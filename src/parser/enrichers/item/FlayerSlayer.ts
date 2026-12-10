import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Flayer Slayer (Phandelver and Below: The Shattered Obelisk): a +1 greataxe (DDB's) dealing an
 * extra 1d12 slashing to an Aberration (DDB's restricted attack). An Aberration it hits while
 * grappling makes a DC 15 Strength save or releases each creature it grapples (the parsed save,
 * retimed to the hit). Both are the attuned axe's magic, so they are hidden until it is attuned.
 */
export default class FlayerSlayer extends DDBEnricherData {

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        const activities = (enricher.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
        for (const activity of Object.values(activities)) {
          if (activity.type === "attack" && activity.name?.startsWith("Restriction:")) {
            foundry.utils.setProperty(activity, "visibility.requireMagic", true);
          }
          if (activity.type !== "save") continue;
          activity.name = "Release Grapple";
          activity.activation = {
            type: "special",
            value: null,
            condition: "You hit an Aberration that is grappling a creature: on a failure it releases each creature it grapples",
            override: true,
          } as I5eActivity["activation"];
          // the triggering hit sets the reach, so a reach weapon's hit counts
          activity.range = { value: null, units: "spec", special: "The creature you hit", override: true } as I5eActivity["range"];
          foundry.utils.setProperty(activity, "target", {
            override: true,
            prompt: true,
            affects: { count: "1", type: "creature", choice: false, special: "" },
            template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
          });
          foundry.utils.setProperty(activity, "damage.onSave", "none");
          foundry.utils.setProperty(activity, "duration", instantDuration());
          foundry.utils.setProperty(activity, "visibility.requireMagic", true);
        }
      },
    };
  }

}
