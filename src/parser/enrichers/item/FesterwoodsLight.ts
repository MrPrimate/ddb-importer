import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { castFallbacks, dropCastFallbacks, itemFeature, itemProperty, offMidiHitPath, ownUseCastFallbacks, setItemCastDetails, setItemCastUses } from "./_ItemActivities";

/**
 * Festerwood's Light (The Griffon's Saddlebag: Book One): a +1 rapier with 5 charges, 1d3 + 2 back at
 * dusk (DDB's). Held, it sheds Bright Light in 10 feet and Dim Light 10 feet beyond (a token light
 * effect); its wielder is immune to magical contagions (text). Once per dusk a Magic action dusts all
 * other creatures within 30 feet with spores (Spore Wave): allies can take a Reaction to attack or
 * move, enemies make a DC 17 Constitution save or are Incapacitated until the end of your next turn.
 * A charge casts DDB's spells (save DC 17; charm person and moonbeam at level 4), dancing lights is
 * at will, and a charge removes a Spore Counter from a willing creature touched (Spore Cleansing).
 */
export default class FesterwoodsLight extends WeaponProperties {

  static WAVE = "Spore Wave";

  static LEVEL_4 = ["Charm Person", "Moonbeam"];

  static SPELLS = ["Charm Person", "Compulsion", "Confusion", "Contagion", "Faerie Fire", "Locate Animals or Plants", "Moonbeam"];

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    return [
      itemProperty(FesterwoodsLight.WAVE, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        activationType: "action",
        condition: "Raise the blade and speak the command word: all other creatures within 30 feet are dusted with spores. Each ally can immediately take a Reaction to make one attack with a weapon or an Unarmed Strike, or move up to half its Speed without provoking Opportunity Attacks; enemies make the save",
        save: { ability: ["con"], formula: "17" },
        template: { type: "radius", size: "30", count: "1", contiguous: false } as I5eActivityTarget["template"],
        range: { value: null, units: "self" },
        uses: { max: "1", period: "dusk" },
      }),
      itemFeature("Spore Cleansing", {
        activationType: "action",
        condition: "Touch a willing creature with the rapier: remove 1 Spore Counter from it",
        charges: "1",
        targetCreature: true,
        range: { value: "", units: "touch" },
      }),
      ...castFallbacks(FesterwoodsLight.SPELLS.map((spell) => ({
        spell,
        charges: 1,
        dc: 17,
        ...(FesterwoodsLight.LEVEL_4.includes(spell) ? { condition: "As a level 4 spell" } : {}),
      }))),
      ...ownUseCastFallbacks([{ spell: "Dancing Lights", atWill: true, activation: { type: "action", value: 1, condition: "While holding the rapier" } }]),
    ].map(offMidiHitPath);
  }

  override get effects(): IDDBEffectHint[] {
    if (this.stopDefaultActivity) return [];
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Festerwood's Light: Incapacitated",
        activityMatch: FesterwoodsLight.WAVE,
        statuses: ["Incapacitated"],
        options: { transfer: false, expiry: "sourceEnd", description: "Incapacitated until the end of the rapier wielder's next turn." },
      },
      {
        name: "Festerwood's Light: Light",
        options: { transfer: true, durationSeconds: null, expiry: null, description: "Bright Light in a 10-foot radius and Dim Light for an additional 10 feet while you hold the rapier." },
        tokenChanges: [
          helper.upgradeChange(10, 20, "token.light.bright"),
          helper.upgradeChange(20, 20, "token.light.dim"),
        ],
      },
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      ...Object.fromEntries(FesterwoodsLight.SPELLS.map((spell) => [spell, { dc: 17 }])),
      "Charm Person": { dc: 17, level: 4 },
      "Moonbeam": { dc: 17, level: 4 },
    });
    setItemCastUses(this.data, { unlimited: ["Dancing Lights"] });
    dropCastFallbacks(this, [...FesterwoodsLight.SPELLS, "Dancing Lights"]);
  }

}
