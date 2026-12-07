import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { dropOwnUseCastFallbacks, finishOwnUseCasts, itemProperty, ownUseCastFallbacks } from "./_ItemActivities";

/**
 * Xibalban Blade (The Griffon's Saddlebag: Book Two): a +1 longsword (DDB's bonus) dealing an extra
 * 1d6 necrotic to a creature that is not a construct, plant or undead (Blood Drinker, a damage
 * activity for those hits, in place of DDB's restricted attack). If it dealt that damage in the past
 * hour, an action summons a blood elemental as conjure elemental (DDB's cast, once per dawn): a water
 * elemental that also resists necrotic damage and is neutral evil, healed by the necrotic damage the
 * sword deals while it is under your control within 120 feet. A Cast Conjure Elemental utility on
 * that dawn use stands in when the spell is missing from the compendium.
 */
export default class XibalbanBlade extends WeaponProperties {

  static CASTS: Parameters<typeof finishOwnUseCasts>[1] = [{
    spell: "Conjure Elemental",
    period: "dawn",
    activation: {
      type: "action",
      value: 1,
      condition: "Only if the sword has dealt its extra necrotic damage in the past hour: hold it aloft and speak its command word to summon a blood elemental: choose the water elemental, which also resists necrotic damage and is neutral evil",
    },
  }];

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    const drinker = itemProperty("Blood Drinker", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
      damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, type: "necrotic" })],
      condition: "When you hit a creature that is not a construct, plant, or undead with the sword. While your blood elemental is under your control within 120 feet, it regains hit points equal to this damage",
      range: { value: null, units: "spec", special: "The creature you hit" },
      data: { duration: { value: "", units: "inst", special: "", override: true } },
    });
    // it follows only some hits; midi would otherwise roll it against constructs, plants and undead
    foundry.utils.setProperty(drinker, "overrides.data.midiProperties", { otherActivityCompatible: false });
    foundry.utils.setProperty(drinker, "overrides.allowCritical", true);
    return [drinker, ...ownUseCastFallbacks(XibalbanBlade.CASTS)];
  }

  override async cleanup(): Promise<void> {
    finishOwnUseCasts(this, XibalbanBlade.CASTS);
    dropOwnUseCastFallbacks(this, XibalbanBlade.CASTS);
  }

}
