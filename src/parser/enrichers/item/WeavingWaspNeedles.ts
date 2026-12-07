import DDBEnricherData from "../data/DDBEnricherData";
import { itemCheck, itemFeature } from "./_ItemActivities";

/**
 * Weaving Wasp Needles (The Griffon's Saddlebag: Book Two): a pair of throwing needles. A needle that
 * hits a Large or smaller creature circles it for 1 minute or until it drops to 0 hit points; with both
 * circling the same creature they bind it, Restrained, once per dawn (Bind, spending DDB's daily use),
 * until a bonus action and the command word release it (Release) or a DC 13 Strength check frees it
 * (Escape Check, an action, for itself or a creature within its reach, in place of DDB's 1-minute
 * check). An action and the other command word set them sewing: mending a simple tear in 1 minute,
 * or crafting a simple garment over a short rest (Sew). They also serve as weaver's tools.
 */
export default class WeavingWaspNeedles extends DDBEnricherData {

  static BIND = "Bind";

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const escape = itemCheck("Escape Check", {
      ability: "str",
      dc: "13",
      condition: "The bound creature, or a creature within its reach, uses its action: on a success the bound creature is freed",
    });
    // without one the check would take the thrown needles' range
    foundry.utils.setProperty(escape, "overrides.data.range", { value: null, units: "spec", special: "The bound creature, or one within its reach", override: true });
    const activities = [
      itemFeature(WeavingWaspNeedles.BIND, {
        charges: "1",
        condition: "Both needles circle the same Large or smaller creature, each after hitting it (a needle circles for 1 minute or until the creature drops to 0 hit points): they spin a thread that binds it",
        targetCreature: true,
        rangeSpecial: "The creature both needles circle",
        duration: { value: "", units: "spec", special: "Until freed, or until you release it" },
        effects: true,
      }),
      itemFeature("Release", {
        activationType: "bonus",
        condition: "Speak the needles' command word: the bound creature is released",
      }),
      escape,
      itemFeature("Sew", {
        activationType: "action",
        condition: "Speak the needles' other command word and describe the task: they mend a simple tear in 1 minute, or craft a simple garment from the proper materials over a short rest. Speak it again to stop them early",
        duration: { value: "", units: "spec", special: "Until the task is done or you stop them" },
      }),
    ];
    // none follows a needle attack; midi would otherwise run one on every hit
    for (const activity of activities) {
      foundry.utils.setProperty(activity, "overrides.data.midiProperties", { otherActivityCompatible: false });
    }
    return activities;
  }

  override get override(): IDDBOverrideData {
    return {
      // DDB's dart base makes the needles ammunition for a blowgun; they are thrown
      func: ({ enricher }) => {
        if (enricher.data.type !== "weapon") return;
        const system = enricher.data.system as { properties?: string[]; ammunition?: { type?: string } };
        system.properties = (system.properties ?? []).filter((property) => property !== "amm");
        if (system.ammunition) system.ammunition.type = "";
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Weaving Wasp Needles: Bound",
      activityMatch: WeavingWaspNeedles.BIND,
      statuses: ["Restrained"],
      options: {
        transfer: false,
        durationSeconds: null,
        expiry: null,
        description: "Bound by the needles' magical thread until freed or released. A creature can use its action to make a DC 13 Strength check, freeing itself or another creature within its reach on a success.",
      },
    }];
  }

}
