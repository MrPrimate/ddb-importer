import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, setItemCastDetails, setItemCastUses } from "./_ItemActivities";
import { activityActivation, damagePatch, durationPatch, instantDuration, limitedUses, specialRange } from "../data/ActivityShapes";

/**
 * Shield of the Uven Rune (Waterdeep: Dungeon of the Mad Mage): while holding it, immunity to cold
 * (DDB's modifier); Deadly Rebuke, a reaction dealing 3d6 necrotic to a creature that just hit you
 * with a melee attack; bane (DC 17) once per short or long rest, lasting 1 minute with no
 * concentration (the cast, DDB's item spell or the one read from the description, overrides its
 * duration); Gift of Vengeance moves the magic into a weapon over 8 hours and destroys the shield.
 * The one item use the text parse gave the shield goes, as bane has its own.
 */
export default class ShieldOfTheUvenRune extends DDBEnricherData {

  static SPELL = "Bane";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
  }

  override get activity(): IDDBActivityData {
    const parts = [DDBEnricherData.basicDamagePart({ number: 3, denomination: 6, types: ["necrotic"] })];
    return {
      name: "Deadly Rebuke",
      activationType: "reaction",
      activationCondition: "Immediately after a creature hits you with a melee attack",
      overrideActivation: true,
      noConsumeTargets: true,
      noTemplate: true,
      targetType: "creature",
      targetCount: 1,
      removeDamageParts: true,
      damageParts: parts,
      data: {
        damage: damagePatch({ includeBase: false, parts }),
        range: specialRange("The creature that hit you"),
        duration: instantDuration(),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity("Gift of Vengeance", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationCondition: "Trace the rune on a nonmagical weapon within 5 feet: the shield is destroyed and the weapon becomes a +1 weapon (+3 against a creature type you choose)",
        data: { duration: instantDuration() },
      }, {
        activationOverride: activityActivation({ type: "hour", value: 8 }),
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true, uses: limitedUses({ max: "" }) };
  }

  override async cleanup(): Promise<void> {
    const data = this.data as { system?: { activities?: Record<string, I5eActivity> } };
    setItemCastUses(data, { limited: [ShieldOfTheUvenRune.SPELL], period: "sr" });
    // "The spell does not require concentration and lasts for 1 minute"; dnd5e 6.0 keeps a cast
    // spell's concentration under a duration override, so it is also an ignored property
    setItemCastDetails(data, {
      [ShieldOfTheUvenRune.SPELL]: {
        dc: 17,
        ignoreProperties: ["concentration"],
        duration: durationPatch({ units: "minute", value: "1", special: "", concentration: false }),
      },
    });
  }

}
