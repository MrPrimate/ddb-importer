import DDBEnricherData from "../data/DDBEnricherData";
import { castFallbacks, dropAutoChanges, dropCastFallbacks, itemActivity, itemCast, itemFeature, setItemCastDetails, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Lava Crucible (Where Evil Lives): fire immunity and Draconic and Ignan (DDB's; DDB's +11 to every
 * melee weapon attack is the lava's own attack bonus, so it is dropped). A bonus action fills it with
 * lava, which burns others who touch it for 6d10 fire (the parsed damage, kept). While filled: a
 * lava attack at +11 for 6d10 fire that empties the bowl (a weapon attack to dnd5e, which offers no
 * better classification for it), and scrying (DC 20) and conjure elemental calling only fire
 * elementals, cast at will with their own casting times (a Cast utility per spell stands in when the
 * spell is not in the compendium).
 */
export default class LavaCrucible extends DDBEnricherData {

  static FILLED = "While the crucible is filled with lava";

  // the spells keep their own casting times. A cast's DC override replaces every save formula on the
  // spell, so Scrying's per-mode knowledge and connection DCs all read 20 and the modifier moves to the
  // target's save, where the spell puts it
  static CASTS = [
    { spell: "Scrying", activationType: "minute" as const, activationValue: 10, dc: 20, condition: `${LavaCrucible.FILLED}: every Scrying mode saves against the crucible's DC, so the target adds its knowledge and connection modifier to the save as a situational bonus; the target's image appears in the lava` },
    { spell: "Conjure Elemental", activationType: "minute" as const, activationValue: 1, condition: `${LavaCrucible.FILLED}: only fire elementals` },
  ];

  override get activity(): IDDBActivityData {
    return {
      name: "Touch the Lava",
      activationType: "special",
      activationCondition: "A creature other than you touches the lava in the crucible",
      overrideActivation: true,
      targetType: "creature",
      noTemplate: true,
      data: {
        range: { value: null, units: "touch", special: "", override: true },
        duration: { value: "", units: "inst", special: "", override: true },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const shipped = shippedItemSpellNames(this);
    return [
      itemFeature("Fill with Lava", {
        activationType: "bonus",
        condition: "While holding the crucible: speak the command word to fill it with lava, harmless to you; another bonus action and the command word empty it harmlessly",
      }),
      itemActivity("Lava Attack", DDBEnricherData.ACTIVITY_TYPES.ATTACK, {
        data: {
          attack: { ability: "none", bonus: "11", flat: true, type: { value: "melee", classification: "weapon" } },
          damage: {
            includeBase: false,
            parts: [DDBEnricherData.basicDamagePart({ number: 6, denomination: 10, types: ["fire"] })],
          },
          duration: { value: "", units: "inst", special: "", override: true },
          // the attack is the crucible's magic; dnd5e leaves attacks visible without attunement
          visibility: { requireMagic: true },
        },
      }, {
        generateAttack: true,
        generateDamage: true,
        activationOverride: { type: "action", value: 1, condition: `${LavaCrucible.FILLED}: a creature or mundane object; the attack empties the bowl` },
        rangeOverride: { override: true, value: "5", units: "ft", special: "" },
        targetOverride: { override: true, affects: { count: "1", type: "creatureOrObject" }, template: {} } as IDDBActivityBuild["targetOverride"],
      }),
      ...castFallbacks(LavaCrucible.CASTS),
      ...LavaCrucible.CASTS.filter((cast) => !shipped.includes(cast.spell))
        .map((cast) => itemCast(cast.spell, { dc: cast.dc })),
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, Object.fromEntries(LavaCrucible.CASTS.map((cast) => [cast.spell, {
      activation: { type: cast.activationType, value: cast.activationValue, condition: cast.condition },
      dc: cast.dc,
    }])));
    dropCastFallbacks(this, LavaCrucible.CASTS.map((cast) => cast.spell));
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => dropAutoChanges(enricher.data, ["system.rolls.attack.mwak.bonus"]),
    };
  }

}
