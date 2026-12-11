import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemFeature, offMidiHitPath, weaponStrike } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Shadow Drinker (The Griffon's Saddlebag: Book One): a +1 dagger. A melee hit against a Small or larger
 * enemy can absorb its shadow, once per creature per dusk, wrapping you in a dark haze for up to 10
 * minutes: Invisible while entirely in Dim Light or Darkness (Absorb Shadow, a Shadow Haze effect). An
 * attack with the shrouded dagger deals an extra 1d6 Psychic damage, 2d6 against the creature missing
 * its shadow (Shrouded Strike and Shrouded Strike: Shadowless, in place of DDB's two Restriction
 * attacks); attacking, dealing damage or casting a spell ends the haze. Curse: Vulnerability to Radiant
 * damage (DDB's restricted modifier, an effect).
 */
export default class ShadowDrinker extends WeaponProperties {

  static ABSORB = "Absorb Shadow";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    const psychic = (number: number) => [DDBEnricherData.basicDamagePart({ number, denomination: 6, type: "psychic" })];
    return [
      offMidiHitPath(itemFeature(ShadowDrinker.ABSORB, {
        activationType: "special",
        condition: "You hit a Small or larger enemy with a melee attack roll using the dagger. Only one shadow at a time, and not the same creature's again until the next dusk",
        duration: activityDuration({ units: "minute", value: "10" }),
        effects: true,
      })),
      weaponStrike("Shrouded Strike", {
        parts: psychic(1),
        condition: "The dagger is shrouded in the dark haze. The haze ends after the attack roll",
        requireMagic: true,
      }),
      weaponStrike("Shrouded Strike: Shadowless", {
        parts: psychic(2),
        condition: "The dagger is shrouded in the dark haze and the target is the creature missing its shadow. The haze ends after the attack roll",
        requireMagic: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (this.stopDefaultActivity) return [];
    return [
      {
        name: "Shadow Drinker: Shadow Haze",
        activityMatch: ShadowDrinker.ABSORB,
        options: {
          transfer: false,
          durationSeconds: 600,
          description: "A dark haze surrounds you while you hold the dagger: you have the Invisible condition while entirely in Dim Light or Darkness. It ends after you make an attack roll, deal damage or cast a spell, or as a Bonus Action, and the shadow then returns.",
        },
      },
      {
        name: "Shadow Drinker: Curse",
        changes: [DDBEnricherData.ChangeHelper.unsignedAddChange("radiant", 20, "system.traits.dv.value")],
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "Cursed: Vulnerability to Radiant damage until you are targeted by a Remove Curse spell or similar magic.",
        },
      },
    ];
  }

}
