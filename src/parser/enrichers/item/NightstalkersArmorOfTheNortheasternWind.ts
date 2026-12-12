import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, setItemCastDetails } from "./_ItemActivities";
import { activityDuration, activityRange, activityTarget, bonusActivation, durationPatch, instantDuration, limitedUses, specialRange, targetPatch, templatePatch, weaponRestrictions } from "../data/ActivityShapes";

/**
 * Nightstalker's Armor of the Northeastern Wind (The Griffon's Saddlebag: Book Two):
 * - Retributive Cold: when a creature within 5 feet damages you, your reaction deals it 1d6 cold
 *   (DDB's damage, freed of the dusk use DDB gave it).
 * - Freezing Fog: once per dusk a bonus action casts gaseous form on yourself for 1 minute (DDB's cast
 *   and its dusk use). In that form you can take the Attack action, your attacks being unarmed strikes
 *   of 1d6 cold (an enchant on your Unarmed Strike), and you can still use Retributive Cold.
 */
export default class NightstalkersArmorOfTheNortheasternWind extends DDBEnricherData {

  static FOG_STRIKES = "Freezing Fog Strikes";

  override get activity(): IDDBActivityData {
    return {
      name: "Retributive Cold",
      activationType: "reaction",
      activationCondition: "You take damage from a creature within 5 feet of you while wearing the armor",
      overrideActivation: true,
      noConsumeTargets: true,
      data: {
        uses: limitedUses({ max: "" }),
        range: specialRange("The creature within 5 feet that damaged you"),
        target: activityTarget({
          type: "creature",
          count: "1",
          prompt: true,
        }),
        duration: instantDuration(),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity(NightstalkersArmorOfTheNortheasternWind.FOG_STRIKES, DDBEnricherData.ACTIVITY_TYPES.ENCHANT, {
        noeffect: false,
        activationType: "special",
        activationCondition: "Enchant your Unarmed Strike while in the armor's gaseous form: your attacks with the Attack action are unarmed strikes of frigid fog. Remove the enchantment when the form ends",
        data: {
          restrictions: weaponRestrictions({ categories: ["natural"], allowMagical: true }),
          duration: activityDuration({ units: "minute", value: "1" }),
        } as Partial<I5eActivity>,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        type: "enchant",
        name: NightstalkersArmorOfTheNortheasternWind.FOG_STRIKES,
        activityMatch: NightstalkersArmorOfTheNortheasternWind.FOG_STRIKES,
        changes: [
          // above Martial Arts' custom die (priority 10); dnd5e adds @mod to a weapon's base damage
          // only when the formula lacks it
          helper.overrideChange("true", 30, "system.damage.base.custom.enabled"),
          helper.overrideChange("1d6 + @mod", 30, "system.damage.base.custom.formula"),
          // a Set change removes an entry when the value is prefixed with "-"
          helper.addChange("cold", 20, "system.damage.base.types"),
          helper.addChange("-bludgeoning", 21, "system.damage.base.types"),
        ],
        options: {
          durationSeconds: 60,
          description: "While in the armor's gaseous form, your unarmed strikes deal 1d6 cold damage instead of their normal damage.",
        },
      },
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      "Gaseous Form": {
        activation: bonusActivation("Speak the armor's command word: targeting only yourself, as a frigid cloud of fog that leaves illusory frost on what you touch"),
        range: activityRange({ units: "self", value: "" }),
        target: targetPatch({
          type: "self",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" }),
          prompt: false,
        }),
        duration: durationPatch({ units: "minute", value: "1", special: "", concentration: true }),
      },
    });
  }

}
