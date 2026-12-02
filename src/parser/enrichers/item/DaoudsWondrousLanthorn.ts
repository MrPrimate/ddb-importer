import DDBEnricherData from "../data/DDBEnricherData";
import { castFallbacks, dropCastFallbacks, itemCast, setItemCastDetails, setItemCastUses, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Daoud's Wondrous Lanthorn (Quests from the Infinite Staircase): it always sheds bright light for 60
 * feet and dim light for 60 more (an effect on the bearer, applied while attuned: dnd5e suppresses an
 * attunement item's effects otherwise), where invisible creatures and objects are
 * visible; a bonus action dims it to 5 feet of dim light and back (Dim the Lantern). As an action it
 * casts a spell (DC 20) through its current lenses, burning powdered-gem fuel tracked by hand: reverse
 * gravity, disintegrate, haste, flame strike, hold monster, fear, slow, or prismatic wall through any
 * four (a Cast utility per spell stands in when the spell is not in the compendium). Dimming
 * overrides the bearer's token light, so it hides other light the bearer carries until it is
 * deleted. Its random artifact properties are the DM's.
 */
export default class DaoudsWondrousLanthorn extends DDBEnricherData {

  static DIM = "Dim the Lantern";

  static LENSES: Record<string, string> = {
    "Reverse Gravity": "Amethyst lens, 3,000 gp of fuel",
    "Disintegrate": "Diamond lens, 2,000 gp of fuel",
    "Haste": "Emerald lens, 500 gp of fuel",
    "Flame Strike": "Jacinth lens, 1,000 gp of fuel",
    "Hold Monster": "Ruby lens, 1,000 gp of fuel",
    "Fear": "Sapphire lens, 500 gp of fuel",
    "Slow": "Topaz lens, 500 gp of fuel",
    "Prismatic Wall": "Any four lens colours, 5,000 gp of fuel",
  };

  override get activity(): IDDBActivityData {
    return {
      name: DaoudsWondrousLanthorn.DIM,
      activationType: "bonus",
      activationCondition: "While attuned: dim the lantern to dim light in a 5-foot radius, or brighten it again (delete the effect)",
      noConsumeTargets: true,
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: { value: "", units: "spec", special: "Until you brighten it", override: true },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const shipped = shippedItemSpellNames(this);
    return [
      ...castFallbacks(Object.entries(DaoudsWondrousLanthorn.LENSES).map(([spell, lens]) => ({
        spell,
        dc: 20,
        condition: `${lens}, deducted by hand; the target or point of origin must be in the lantern's bright light`,
      }))),
      ...Object.keys(DaoudsWondrousLanthorn.LENSES).filter((spell) => !shipped.includes(spell)).map((spell) => itemCast(spell, { dc: 20 })),
    ];
  }

  override async cleanup(): Promise<void> {
    const spells = Object.keys(DaoudsWondrousLanthorn.LENSES);
    setItemCastUses(this.data, { unlimited: spells });
    dropCastFallbacks(this, spells);
    setItemCastDetails(this.data, Object.fromEntries(spells.map((spell) => [spell, {
      dc: 20,
      activation: {
        type: "action" as const,
        value: 1,
        condition: `${DaoudsWondrousLanthorn.LENSES[spell]} (deduct it by hand); the target or point of origin must be in the lantern's bright light`,
      },
    }])));
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Daoud's Wondrous Lanthorn: Revealing Light",
        tokenChanges: [
          helper.upgradeChange(60, 20, "token.light.bright"),
          helper.upgradeChange(120, 20, "token.light.dim"),
        ],
        // dnd5e suppresses an attunement item's transfer effects until it is attuned, so the light needs it too
        options: { transfer: true, durationSeconds: null, expiry: null, description: "Bright light in a 60-foot radius and dim light for an additional 60 feet; invisible creatures and objects are visible in its bright light. Applies while the lantern is attuned." },
      },
      {
        name: "Daoud's Wondrous Lanthorn: Dimmed",
        activityMatch: DaoudsWondrousLanthorn.DIM,
        tokenChanges: [
          helper.overrideChange(0, 30, "token.light.bright"),
          helper.overrideChange(5, 30, "token.light.dim"),
        ],
        options: { transfer: false, durationSeconds: null, expiry: null, description: "The lantern is dimmed to dim light in a 5-foot radius. Delete this effect to brighten it." },
      },
    ];
  }

}
