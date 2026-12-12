import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import { riders, toggleOffChanges } from "../data/SelfEnchant";
import { dropAutoChanges, itemCast, itemProperty, itemUses } from "./_ItemActivities";
import { activityDuration, activityTemplate, equipmentRestrictions, feetRange, instantDuration, selfEnchant, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Crown of Storms (The Griffon's Saddlebag: Book Two): lightning and thunder resistance (DDB's), and
 * no lightning or thunder damage on a successful save for half (by hand). Once per dawn, a bonus
 * action takes on the aspect of the stormbringer for 1 minute (ended early as a bonus action): a
 * 30-foot flying speed with hover (DDB applies the speed all the time; it moves into the aspect),
 * an action lightning bolt at a point within 60 feet and at least 15 feet below you (DC 17
 * Dexterity, 4d10 lightning, half on a success, within 5 feet of it), thunderwave cast with an
 * action (DC 17, at 2nd level, the first cast of each aspect at 4th), and a reaction bolt at an
 * attacker within 30 feet that hits you with a weapon (DC 17 Dexterity, 1d10 lightning, half on a
 * success, repeated for each further hit that turn). The aspect's options spend nothing.
 *
 * The aspect is a self-enchantment whose riders are the flying effect, the bolts and the casts, so
 * they only appear while it lasts. The aspect comes once a dawn, so the 4th-level first cast is
 * once a dawn on its own use.
 */
export default class CrownOfStorms extends DDBEnricherData {

  static ASPECT = "Aspect of the Stormbringer";
  static FIRST_WAVE = "Thunderwave: First Cast";
  static ASPECT_EFFECT_ID = "ddbCrownStormAsp";

  static INSTANT = { duration: instantDuration() } as Partial<I5eActivity>;

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.ENCHANT;
  }

  override get activity(): IDDBActivityData {
    return {
      name: CrownOfStorms.ASPECT,
      activationType: "bonus",
      activationCondition: "You spark with electrical power and your eyes glow bright white; use it again (a bonus action) to end it early",
      overrideActivation: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      noTemplate: true,
      rangeSelf: true,
      targetType: "self",
      data: {
        enchant: selfEnchant(),
        restrictions: equipmentRestrictions({ allowMagical: true }),
        duration: activityDuration({ units: "minute", value: "1" }),
        target: targetPatch({
          type: "self",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
      },
    };
  }

  /** The aspect's activities, built here so their ids can be named as the enchantment's riders. */
  get aspectActivities(): IDDBAdditionalActivity[] {
    const firstWave = itemCast("Thunderwave", { dc: 17, level: 4, perPeriod: "dawn" });
    firstWave.init = { ...firstWave.init!, name: CrownOfStorms.FIRST_WAVE, id: utils.namedIDStub(CrownOfStorms.FIRST_WAVE, { prefix: "cast" }) };
    return [
      itemProperty("Lightning Bolt", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["dex"], dc: "17" },
        damageParts: [DDBEnricherData.basicDamagePart({ number: 4, denomination: 10, types: ["lightning"] })],
        onSave: "half",
        activationType: "action",
        condition: "While the aspect persists: a point on the ground you can see, at least 15 feet below you",
        template: activityTemplate({ type: "radius", size: "5" }),
        range: feetRange("60"),
        noeffect: true,
        data: CrownOfStorms.INSTANT,
      }),
      itemProperty("Retaliating Bolt", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["dex"], dc: "17" },
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 10, types: ["lightning"] })],
        onSave: "half",
        activationType: "reaction",
        condition: "While the aspect persists, when an attacker within 30 feet hits you with a weapon attack. It repeats the save each time it hits you again before the end of this turn (use this again without spending another reaction)",
        range: feetRange("30"),
        noeffect: true,
        data: CrownOfStorms.INSTANT,
      }),
      itemCast("Thunderwave", { dc: 17, level: 2 }),
      firstWave,
    ];
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return this.aspectActivities;
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const description = "A flying speed of 30 feet, and you can hover. You can release lightning bolts (action), cast thunderwave (action; the first cast of each aspect at 4th level) and strike back at attackers (reaction).";
    return [
      {
        name: "Crown of Storms: Stormbringer",
        changes: [
          helper.upgradeChange("30", 20, "system.attributes.movement.speeds.fly"),
          helper.overrideChange("true", 20, "system.attributes.movement.hover"),
        ],
        options: { transfer: true, durationSeconds: null, expiry: null, description },
        data: { _id: CrownOfStorms.ASPECT_EFFECT_ID },
      },
      {
        name: CrownOfStorms.ASPECT,
        type: "enchant",
        activityMatch: CrownOfStorms.ASPECT,
        changes: toggleOffChanges("End the Aspect"),
        options: { transfer: false, description },
        data: {
          flags: {
            ddbimporter: riders({
              activities: this.aspectActivities.map((activity) => activity.init!.id!),
              effects: [CrownOfStorms.ASPECT_EFFECT_ID],
            }),
          },
        },
      },
    ];
  }

  override async cleanup(): Promise<void> {
    // both casts are the enricher's own, so the description reader adds none
    for (const activity of Object.values((this.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {})) {
      if (activity.type !== "cast") continue;
      const first = activity.name === CrownOfStorms.FIRST_WAVE;
      foundry.utils.setProperty(activity, "activation", {
        type: "action",
        value: 1,
        condition: first
          ? "The first thunderwave you cast each time you take on the aspect"
          : "While the aspect persists, after its first cast (Thunderwave: First Cast)",
        override: true,
      });
    }
  }

  override get override(): IDDBOverrideData {
    return {
      ...itemUses(this, "1", [{ period: "dawn", type: "recoverAll" }]),
      func: ({ enricher }) => {
        dropAutoChanges(enricher.data, ["system.attributes.movement.speeds.fly"]);
      },
    };
  }

}
