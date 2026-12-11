import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty } from "./_ItemActivities";
import { activityDuration, instantDuration, specialRange, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Acidlight Ammunition (The Griffon's Saddlebag: Book One), the root and each piece (the name hint):
 * a hit lodges the burning piece in the target for 1 minute (Lodge, applying the effect, no damage):
 * dim light 5 feet out on its token, Disadvantage on Dexterity (Stealth) checks and 1d4 acid damage at
 * the start of each of its turns (a midi OverTime on the effect, else Acid Burn rolled by hand). A
 * Utilize action removes and snuffs it, and the target can't benefit from being Invisible while it is
 * lodged (by hand). The attack that fires the piece spends it.
 */
export default class AcidlightAmmunition extends DDBEnricherData {

  static BURN = "Acid Burn";

  static LODGE = "Lodge";

  // a damage activity applying the effect would also roll the burn on the hit under midi
  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: AcidlightAmmunition.LODGE,
      activationType: "special",
      activationCondition: "The ammunition hits a creature: it lodges there, lit, for 1 minute or until a creature takes a Utilize action to remove it",
      overrideActivation: true,
      noConsumeTargets: true,
      removeDamageParts: true,
      data: {
        range: specialRange("The creature the ammunition hit"),
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
        duration: activityDuration({ units: "minute", value: "1" }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty(AcidlightAmmunition.BURN, DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, type: "acid" })],
        condition: "At the start of each of its turns while the ammunition stays lit in it (midi-qol rolls this from the effect)",
        range: specialRange("The creature the ammunition is lodged in"),
        noeffect: true,
        // the OverTime rolls the burn; midi would otherwise roll it on every hit too
        midiOtherActivityCompatible: false,
        data: {
          duration: instantDuration(),
        },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  /** DDB's 1d4 acid is the ammunition's base damage, which dnd5e adds to the hit; the acid burns later. */
  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        foundry.utils.setProperty(enricher.data, "system.damage.base", { number: null, denomination: null, bonus: "", types: [], custom: { enabled: false, formula: "" } });
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [{
      name: "Acidlight Ammunition: Lit",
      activityMatch: AcidlightAmmunition.LODGE,
      changes: [
        helper.disadvantageSkillChange("ste"),
        helper.upgradeChange("5", 20, "token.light.dim"),
      ],
      midiChanges: [
        helper.customChange(`turn=start,damageRoll=1d4,damageType=acid,label=${AcidlightAmmunition.BURN},killAnim=true`, 20, "flags.midi-qol.OverTime"),
      ],
      options: {
        transfer: false,
        durationSeconds: 60,
        description: "Lit acidlight ammunition is lodged in this creature: bright light in its space and dim light 5 feet beyond, 1d4 acid damage at the start of each of its turns, Disadvantage on Dexterity (Stealth) checks, and no benefit from the Invisible condition. A creature can take a Utilize action to remove and snuff it out.",
      },
    }];
  }

}
