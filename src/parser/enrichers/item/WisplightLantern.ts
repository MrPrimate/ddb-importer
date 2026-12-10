import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { activityRange, instantDuration } from "../data/ActivityShapes";

/**
 * Wisplight Lantern (The Griffon's Saddlebag: Book One): a fuelless Hooded Lantern whose blue flame sheds
 * Bright Light in a 5- to 20-foot radius and as much Dim Light beyond, adjusted or closed as a Bonus Action
 * (a light effect at its widest, 20 and 40 feet, to edit or disable). 4 charges, 1d3 + 1 back at dusk
 * (DDB's): a Magic action and a charge touching a Large or smaller corpse show an illusion of its last 6
 * seconds of conscious life, once per corpse and never for Undead (Reveal Last Moments); a Magic action,
 * a command word and a charge make the light flash red if any Undead are within 60 feet and not behind
 * Total Cover (Detect Undead, DDB's utility).
 */
export default class WisplightLantern extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Detect Undead",
      activationType: "action",
      activationCondition: "Speak the command word while holding the lantern: its light flashes red if there are any Undead within 60 feet of you that aren't behind Total Cover",
      overrideActivation: true,
      noeffect: true,
      data: {
        duration: instantDuration(),
        range: activityRange({ units: "self", value: "" }),
        target: {
          override: true,
          affects: { count: "", type: "creature", choice: false, special: "Undead not behind Total Cover" },
          template: { count: "", contiguous: false, type: "radius", size: "60", width: "", height: "", units: "ft" },
          prompt: false,
        },
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const reveal = itemFeature("Reveal Last Moments", {
      activationType: "action",
      charges: "1",
      range: { value: "", units: "touch" },
      condition: "Touch the lantern to a Large or smaller corpse: a ghostly illusion silently reenacts the last 6 seconds of its conscious life, showing only its actions. No effect on Undead; once per corpse",
    });
    if (reveal.build) {
      reveal.build.targetOverride = {
        override: true,
        affects: { count: "1", type: "object", choice: false, special: "A Large or smaller corpse" },
        template: {},
      } as IDDBActivityBuild["targetOverride"];
    }
    return [reveal];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [{
      name: "Wisplight Lantern: Blue Flame",
      options: {
        transfer: true,
        durationSeconds: null,
        expiry: null,
        description: "The lantern sheds Bright Light in a 5- to 20-foot radius and Dim Light for an additional number of feet equal to that radius. Edit the radius, or disable this while the hood is closed.",
      },
      tokenChanges: [
        helper.upgradeChange(20, 20, "token.light.bright"),
        helper.upgradeChange(40, 20, "token.light.dim"),
        helper.overrideChange("#4f8fff", 20, "token.light.color"),
        helper.overrideChange("0.4", 20, "token.light.alpha"),
      ],
    }];
  }

}
