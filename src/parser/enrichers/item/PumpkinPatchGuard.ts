import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import { itemActivity, itemActivityId, removeItemSpellCasts } from "./_ItemActivities";
import { ACTIVE_CONSUMABLE_OVERRIDE, activeConsumableDrink, activeConsumableEffects } from "./_ActiveConsumable";
import { selfRange, specialDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Pumpkin Patch Guard (Obojima: Tales from the Tall Grass): for 1 minute your head is a jack-o'-lantern
 * whose eyes cast a 15-foot cone of glowing light, putting the creatures in it under the effects of
 * Faerie Fire; at the start of each of your turns you pick the cone's facing and whether it is on.
 * Drinking is a self-enchantment (see _ActiveConsumable) whose rider Lantern Gaze places the cone and
 * applies Faerie Fire's outline (dim light, and with Midi-QOL or AC5e attacks against the creature have
 * Advantage). There is no save, so DDB's Faerie Fire cast, which would ask for one, is not built.
 */
export default class PumpkinPatchGuard extends DDBEnricherData {

  static GAZE = "Lantern Gaze";

  static EFFECT_ID = utils.namedIDStub("Pumpkin Patch Guard", { prefix: "eff" });

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.ENCHANT;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return activeConsumableDrink({
      activationType: "bonus",
      duration: { value: "1", units: "minute" },
    });
  }

  override get override(): IDDBOverrideData {
    return ACTIVE_CONSUMABLE_OVERRIDE;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity(PumpkinPatchGuard.GAZE, DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationType: "special",
        activationCondition: "At the start of each of your turns: choose which way the cone faces and whether it is active",
        noeffect: false,
        noTemplate: false,
        data: {
          range: selfRange(),
          target: targetPatch({
            type: "creature",
            count: "",
            choice: false,
            special: "Each creature in the cone",
            template: templatePatch({ count: "1", contiguous: false, type: "cone", size: "15", units: "ft" }),
            override: true,
          }),
          duration: specialDuration("Until the start of your next turn"),
        } as Partial<I5eActivity>,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      ...activeConsumableEffects({
        name: "Pumpkin Patch Guard",
        endName: "End Pumpkin Patch Guard",
        effectId: PumpkinPatchGuard.EFFECT_ID,
        description: "For 1 minute your head is a jack-o'-lantern. Its eyes cast a 15-foot cone of glowing light: creatures in it are under the effects of the Faerie Fire spell. At the start of each of your turns you decide which way the cone faces and whether it is active.",
        activityRiders: [itemActivityId(PumpkinPatchGuard.GAZE)],
      }),
      {
        name: "Pumpkin Patch Guard: Faerie Fire",
        activityMatch: PumpkinPatchGuard.GAZE,
        changes: [
          // can't benefit from being Invisible, as Starry Wisp and Faerie Fire do it
          helper.conditionImmunityChange("invisible"),
          helper.upgradeChange("10", 20, "token.light.dim"),
          helper.overrideChange("#e8862a", 20, "token.light.color"),
          helper.overrideChange("0.65", 20, "token.light.alpha"),
        ],
        midiChanges: [helper.customChange("1", 20, "flags.midi-qol.grants.advantage.attack.all")],
        ac5eChanges: [helper.ac5eChange("1", 20, "flags.automated-conditions-5e.grants.attack.advantage")],
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: "sourceStart",
          description: "Outlined in the jack-o'-lantern's light, as Faerie Fire: you shed dim light in a 10-foot radius, can't benefit from being Invisible, and attack rolls against you have Advantage. It lasts while you stay in the cone; the drinker re-aims it at the start of each of their turns.",
        },
      },
    ];
  }

  override async cleanup(): Promise<void> {
    removeItemSpellCasts(this);
  }

}
