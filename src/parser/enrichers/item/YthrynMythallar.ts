import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, setItemCastDetails } from "./_ItemActivities";
import { activityActivation, activityRange, damagePatch, feetRange, instantDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Ythryn Mythallar (Icewind Dale: Rime of the Frostmaiden): a 50-foot globe shedding bright light in
 * a 300-foot radius and dim light for 300 feet more. An attuned creature (with the other attuned
 * creatures' consent) can fly it at 30 feet per action, recharge a held magic item within 30 feet
 * as an action, and cast control weather through it with no components and a 50-mile radius (the
 * cast is DDB's item spell or the one read from the description). A
 * creature touching the globe makes a DC 22 Constitution save (Undead with Disadvantage) against
 * 20d10 + 70 radiant damage, half on a success: the parsed save, without its 300-foot template,
 * usable without attunement, with Undead Disadvantage as an AC5e grant.
 */
export default class YthrynMythallar extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Touch the Globe",
      activationType: "special",
      activationCondition: "A creature touches the globe; Undead have Disadvantage on the save",
      noConsumeTargets: true,
      noTemplate: true,
      targetType: "creature",
      targetCount: 1,
      // a hazard of the globe itself, usable from an unattuned stand-in
      requireMagic: false,
      data: {
        damage: damagePatch({ onSave: "half" }),
        duration: instantDuration(),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Move the Mythallar", {
        activationType: "action",
        condition: "On the same plane: it flies 30 feet in any direction you choose, with all matter within 500 feet of it",
      }),
      itemFeature("Recharge Item", {
        activationType: "action",
        condition: "A magic item you hold within 30 feet of the mythallar regains all its expended charges or uses; it can't be recharged this way again until it regains them on its own",
        range: feetRange("30"),
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        // with AC5e, an Undead touching the globe rolls its save with Disadvantage
        name: "Ythryn Mythallar: Undead",
        ac5eOnly: true,
        ac5eChanges: [
          helper.ac5eChange(
            `${helper.ac5eSelfItemCondition()} && activity.name === 'Touch the Globe' && rollingActor.creatureType.includes('undead')`,
            20,
            "flags.automated-conditions-5e.grants.save.disadvantage",
          ),
        ],
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "Undead have Disadvantage on the saving throw against touching the globe. On an actor standing in for the mythallar, equip and attune the item for this to apply.",
        },
      },
      {
        name: "Ythryn Mythallar: Light",
        options: {
          transfer: true,
          disabled: true,
          description: "The globe sheds bright light in a 300-foot radius and dim light for an additional 300 feet. On an actor standing in for the mythallar, equip and attune the item, then enable this effect.",
        },
        tokenChanges: [
          helper.upgradeChange(300, 20, "token.light.bright"),
          helper.upgradeChange(600, 20, "token.light.dim"),
          helper.overrideChange("#ffffff", 20, "token.light.color"),
          helper.overrideChange("0.2", 20, "token.light.alpha"),
        ],
      },
    ];
  }

  override async cleanup(): Promise<void> {
    // control weather's own 10-minute casting, with the item's conditions on it
    setItemCastDetails(this.data as { system?: { activities?: Record<string, I5eActivity> } }, {
      "Control Weather": {
        // the spell's own 5-mile radius, widened
        range: activityRange({ units: "mi", value: "50" }),
        target: targetPatch({
          type: "",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ count: "1", contiguous: false, type: "radius", size: "50", width: "", height: "", units: "mi" }),
        }),
        activation: activityActivation({
          type: "minute",
          value: 10,
          condition: "Within 30 feet of the mythallar for the whole casting time, with the other attuned creatures' consent; you need not be outdoors, and the spell covers a 50-mile radius",
        }),
      },
    });
  }

}
