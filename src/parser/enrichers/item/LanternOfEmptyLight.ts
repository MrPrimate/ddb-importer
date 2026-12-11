import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { permanentDuration } from "../data/ActivityShapes";

/**
 * Lantern of Empty Light (Abomination Vaults): a Bonus Action channels its light like a Hooded
 * Lantern (bright 30 feet, dim 30 more) or a Bullseye Lantern (a 60-foot cone, dim 60 more), each a
 * light effect. Empty Light of Reverie and Empty Light of Death are DDB's saves, now Magic actions
 * (DDB's parse made them Bonus Actions) once per dawn each; Reverie's Charmed and Incapacitated last
 * while you concentrate and the creature can see the lantern, and only Reverie applies them (DDB
 * linked them to the Undead's Dexterity save too).
 */
export default class LanternOfEmptyLight extends DDBEnricherData {

  static HOODED = "Hooded Light";
  static BULLSEYE = "Bullseye Light";

  // the parsed saves stay beside the added activities
  override get keepParsedActivities(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(LanternOfEmptyLight.HOODED, {
        activationType: "bonus",
        condition: "Make hand gestures to channel the lantern's light like a Hooded Lantern",
        duration: permanentDuration(),
        effects: true,
      }),
      itemFeature(LanternOfEmptyLight.BULLSEYE, {
        activationType: "bonus",
        condition: "Make hand gestures to channel the lantern's light like a Bullseye Lantern",
        duration: permanentDuration(),
        effects: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    // the modes replace each other, so each sets the angle and the player removes the other mode's effect
    const light = (bright: number, angle: string) => [
      helper.upgradeChange(bright, 20, "token.light.bright"),
      helper.upgradeChange(bright * 2, 20, "token.light.dim"),
      helper.overrideChange(angle, 20, "token.light.angle"),
      helper.overrideChange("#9fc6ff", 20, "token.light.color"),
      helper.overrideChange("0.4", 20, "token.light.alpha"),
    ];
    return [
      {
        name: "Lantern of Empty Light: Hooded",
        activityMatch: LanternOfEmptyLight.HOODED,
        tokenChanges: light(30, "360"),
        options: { transfer: false, durationSeconds: null, expiry: null, description: "Pale blue bright light in a 30-foot radius and dim light for an additional 30 feet. Remove the Bullseye effect when switching to this mode." },
      },
      {
        name: "Lantern of Empty Light: Bullseye",
        activityMatch: LanternOfEmptyLight.BULLSEYE,
        tokenChanges: light(60, "53"),
        options: { transfer: false, durationSeconds: null, expiry: null, description: "Pale blue bright light in a 60-foot cone and dim light for an additional 60 feet. Remove the Hooded effect when switching to this mode." },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        const activities = (enricher.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
        for (const activity of Object.values(activities)) {
          if (activity.type !== "save") continue;
          const death = (/Death/).test(activity.name ?? "");
          activity.activation = {
            type: "action",
            value: 1,
            condition: death
              ? "Focus the lantern's light on an Undead creature you can see (with the Incorporeal Movement trait, some of its ectoplasm is drawn into the lantern)"
              : "Focus the lantern's light on a creature you can see that can see the light. The effect ends if the creature takes damage, if someone uses an action to shake it out of its stupor, or if it can no longer see the lantern",
            override: true,
          } as I5eActivity["activation"];
          activity.duration = death
            ? { value: "", units: "inst", special: "", override: true, concentration: false } as I5eActivity["duration"]
            : { value: "", units: "spec", special: "As long as you maintain Concentration and the creature can see the lantern", override: true, concentration: true } as I5eActivity["duration"];
          activity.uses = { spent: 0, max: "1", recovery: [{ period: "dawn", type: "recoverAll" }] } as I5eActivity["uses"];
          foundry.utils.setProperty(activity, "consumption.targets", [
            { type: "activityUses", target: "", value: "1", scaling: { mode: "", formula: "" } },
          ]);
          if (death) activity.effects = [];
        }
      },
    };
  }

}
