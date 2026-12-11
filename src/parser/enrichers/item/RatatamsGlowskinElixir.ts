import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import { itemActivity, itemActivityId } from "./_ItemActivities";
import { ACTIVE_CONSUMABLE_OVERRIDE, activeConsumableDrink, activeConsumableEffects } from "./_ActiveConsumable";
import { activityDuration, activitySave, limitedUses, selfRange, specialDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Ratatam's Glowskin Elixir (Obojima: Tales from the Tall Grass): for 8 hours your skin sheds dim light
 * in a 10-foot radius; a Bonus Action intensifies it to bright light in 10 feet and dim light 10 feet
 * beyond, or diminishes it again; and an action flares it: each creature within 30 feet that can see
 * makes a DC 16 Constitution save or is Blinded for 1 minute, repeating the save at the end of each of
 * its turns. The flare ends the potion. Drinking is a self-enchantment (see _ActiveConsumable) whose
 * rider effect carries the dim light and whose riders are Intensify (a brighter light effect, deleted to
 * diminish it) and Flare (the save, one use), in place of the parse's touch-range save on drinking.
 */
export default class RatatamsGlowskinElixir extends DDBEnricherData {

  static INTENSIFY = "Intensify";

  static FLARE = "Flare";

  static EFFECT_ID = utils.namedIDStub("Ratatam's Glowskin Elixir", { prefix: "eff" });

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
      duration: { value: "8", units: "hour" },
    });
  }

  override get override(): IDDBOverrideData {
    return ACTIVE_CONSUMABLE_OVERRIDE;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity(RatatamsGlowskinElixir.INTENSIFY, DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationType: "bonus",
        activationCondition: "Brighten the glow; delete the Intensified effect (another Bonus Action) to diminish it again",
        noeffect: false,
        data: {
          duration: specialDuration("Until you diminish it or the potion ends"),
        } as Partial<I5eActivity>,
      }),
      itemActivity(RatatamsGlowskinElixir.FLARE, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        activationType: "action",
        activationCondition: "A flare of blinding light, which ends the potion (use End Glowskin Elixir)",
        noeffect: false,
        noTemplate: false,
        noConsumeTargets: false,
        addActivityConsume: true,
        data: {
          // one flare per drink: each drink adds a fresh copy of this rider
          uses: limitedUses({ max: "1" }),
          save: activitySave({ ability: ["con"], dc: "16" }),
          range: selfRange(),
          target: targetPatch({
            type: "creature",
            count: "",
            choice: false,
            special: "Each creature within 30 feet of you that can see",
            template: templatePatch({ count: "1", contiguous: false, type: "radius", size: "30", units: "ft" }),
            override: true,
          }),
          duration: activityDuration({ units: "minute", value: "1" }),
        } as Partial<I5eActivity>,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      ...activeConsumableEffects({
        name: "Ratatam's Glowskin Elixir",
        endName: "End Glowskin Elixir",
        effectId: RatatamsGlowskinElixir.EFFECT_ID,
        description: "For 8 hours your skin sheds dim light in a 10-foot radius. As a Bonus Action you can intensify it (bright light in a 10-foot radius and dim light for an additional 10 feet) or diminish it again. As an action you can flare it: each creature within 30 feet of you that can see makes a DC 16 Constitution saving throw or is Blinded for 1 minute, repeating the save at the end of each of its turns. The flare ends the potion.",
        activityRiders: [itemActivityId(RatatamsGlowskinElixir.INTENSIFY), itemActivityId(RatatamsGlowskinElixir.FLARE)],
        riderEffect: {
          changes: [helper.upgradeChange("10", 20, "token.light.dim")],
        },
      }),
      {
        name: "Ratatam's Glowskin Elixir: Intensified",
        activityMatch: RatatamsGlowskinElixir.INTENSIFY,
        changes: [
          helper.upgradeChange("10", 20, "token.light.bright"),
          helper.upgradeChange("20", 20, "token.light.dim"),
        ],
        options: {
          transfer: false,
          // an applied effect, not one of the enchantment's riders, so it does not end with the potion
          durationSeconds: 28800,
          description: "Your glowing skin sheds bright light in a 10-foot radius and dim light for an additional 10 feet. Delete this effect to diminish the light again, and when the potion ends or after the flare.",
        },
      },
      {
        name: "Ratatam's Glowskin Elixir: Blinded",
        activityMatch: RatatamsGlowskinElixir.FLARE,
        statuses: ["Blinded"],
        options: {
          transfer: false,
          durationSeconds: 60,
          description: "Blinded by the flare. Repeat the DC 16 Constitution saving throw at the end of each of your turns, ending the effect on a success.",
        },
        midiChanges: [
          helper.overTimeSaveChange({ document: this.data, turn: "end", saveAbility: "con", dc: 16 }),
        ],
      },
    ];
  }

}
