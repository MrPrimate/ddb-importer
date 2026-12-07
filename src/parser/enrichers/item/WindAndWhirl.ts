import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import WeaponProperties from "./_WeaponProperties";
import { itemProperty, itemUses } from "./_ItemActivities";

/**
 * Wind and Whirl (The Griffon's Saddlebag: Book Two): a pair of +1 scimitars (DDB's bonus) attuned as
 * one, thrown 20/60 feet (the range DDB leaves out), flying back after a ranged attack. Once per dawn
 * (the text's use), an action throws both at a point within 60 feet (Whirlwind): a 15-foot-radius,
 * 30-foot-high cylinder, DC 15 Strength save, 6d6 bludgeoning and flung 20 feet and knocked Prone on
 * a failure, half damage only on a success. A flung creature that strikes an object takes 1d6 per 10
 * feet thrown (Flung Into an Object); one thrown at another creature makes that creature save
 * (Flung Into a Creature: DC 15 Dexterity, the same damage and Prone). The thrown distance is the
 * scaling step, with nothing to spend.
 */
export default class WindAndWhirl extends WeaponProperties {

  static WHIRLWIND = "Whirlwind";

  static INTO_CREATURE = "Flung Into a Creature";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    const impact = [DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, type: "bludgeoning", scalingMode: "whole", scalingNumber: 1 })];
    const scaled = { addConsumptionScalingMax: "2" };
    const activities = [
      itemProperty(WindAndWhirl.WHIRLWIND, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["str"], formula: "15" },
        damageParts: [DDBEnricherData.basicDamagePart({ number: 6, denomination: 6, type: "bludgeoning" })],
        onSave: "half",
        activationType: "action",
        charges: "1",
        condition: "Speak the command words and throw both scimitars at a point you can see: on a failure a creature is flung 20 feet from the point in a random direction and knocked Prone. The scimitars then fly back to your hands",
        template: { type: "cylinder", size: "15", height: "30", count: "1" },
        range: { value: "60", units: "ft" },
        data: { duration: { value: "", units: "inst", special: "", override: true } },
      }),
      itemProperty("Flung Into an Object", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: impact,
        condition: "A creature flung by the whirlwind strikes an object, such as a wall or the floor: 1d6 for every 10 feet it was thrown (set the scaling to the tens of feet)",
        range: { value: null, units: "spec", special: "The flung creature" },
        data: { duration: { value: "", units: "inst", special: "", override: true } },
      }),
      itemProperty(WindAndWhirl.INTO_CREATURE, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["dex"], formula: "15" },
        damageParts: impact,
        condition: "A creature flung by the whirlwind is thrown at another creature, which takes the same damage as the flung one (1d6 for every 10 feet thrown: set the scaling to the tens of feet) and is knocked Prone on a failure",
        range: { value: null, units: "spec", special: "The creature struck" },
        data: { duration: { value: "", units: "inst", special: "", override: true } },
      }),
    ];
    for (const activity of activities.slice(1)) {
      activity.overrides = { ...activity.overrides, ...scaled };
    }
    // none follows a scimitar hit; midi would otherwise run one on each
    for (const activity of activities) {
      foundry.utils.setProperty(activity, "overrides.data.midiProperties", { otherActivityCompatible: false });
    }
    return activities;
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Status: Prone",
      activitiesMatch: [WindAndWhirl.WHIRLWIND, WindAndWhirl.INTO_CREATURE],
      statuses: ["Prone"],
      options: { transfer: false, durationSeconds: null, expiry: null },
    }];
  }

  override get override(): IDDBOverrideData {
    return {
      ...itemUses(this, "1", [{ period: "dawn", type: "recoverAll" }]),
      data: {
        system: {
          range: { value: 20, long: 60, units: "ft" },
        },
      },
      // thrown, the scimitar flies back to your hand
      func: ({ enricher }) => {
        if (enricher.data.type !== "weapon") return;
        const system = enricher.data.system as { properties?: string[] };
        system.properties = utils.addToProperties(system.properties ?? [], "ret");
      },
    };
  }

}
