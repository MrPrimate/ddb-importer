import WeaponProperties from "./_WeaponProperties";
import { castFallbacks, dropCastFallbacks, itemFeature, offMidiHitPath, setItemCastDetails } from "./_ItemActivities";

/**
 * Sword of the Spelldrinker (The Griffon's Saddlebag: Book One): a +3 longsword with 2 charges, 1d2 back
 * at dusk (DDB's). A charge casts counterspell (DDB's cast, as a Reaction): the caster automatically fails
 * against a spell of level 5 or lower and succeeds against one of level 6 or higher. A spell stopped this
 * way can be absorbed for 8 hours, one at a time, and released with the action or Bonus Action of its
 * casting time using the original caster's slot level, DC, attack bonus and ability (Release Absorbed
 * Spell). Treating magical light and Darkness as nonmagical and breathing anywhere are description only.
 */
export default class SwordOfTheSpelldrinker extends WeaponProperties {

  static COUNTER = "The caster automatically fails its save against a spell of level 5 or lower and succeeds against one of level 6 or higher. A spell interrupted this way can be absorbed into the sword";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    return [
      offMidiHitPath(itemFeature("Release Absorbed Spell", {
        activationType: "action",
        condition: "While holding the sword: release the absorbed spell (a Bonus Action if that is its casting time), using the original caster's slot level, spell save DC, spell attack bonus and spellcasting ability",
      })),
      ...castFallbacks([{ spell: "Counterspell", charges: 1, activationType: "reaction", condition: SwordOfTheSpelldrinker.COUNTER }]).map(offMidiHitPath),
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      Counterspell: {
        activation: {
          type: "reaction",
          value: 1,
          condition: SwordOfTheSpelldrinker.COUNTER,
        },
      },
    });
    dropCastFallbacks(this, ["Counterspell"]);
  }

}
