import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import {
  castFallbacks, dropCastFallbacks, itemFeature, itemProperty, offMidiHitPath, setItemCastDetails,
} from "./_ItemActivities";

/**
 * Pike of the Forgotten Legion (The Griffon's Saddlebag: Book One): a +2 pike with 6 charges, 1d4 + 2
 * back at dusk (DDB's), casting mirror image, phantom steed, speak with dead (1 each) or spirit guardians
 * (2) at DC 17. Once on each of your turns a hit can haunt a non-Undead target with a spectral warrior,
 * Disadvantage on attacks against you until the start of your next turn (Spectral Warrior). A Magic
 * action and 3 charges send a 50-by-25-foot Line of spectral warriors: DC 17 Intelligence save (Undead
 * succeed), 3d10 Necrotic and 3d10 Psychic damage and haunted on a failure, half damage only on a
 * success (Haunting Phalanx).
 */
export default class PikeOfTheForgottenLegion extends WeaponProperties {

  static SPECTRAL = "Spectral Warrior";

  static PHALANX = "Haunting Phalanx";

  static CASTS = [
    { spell: "Mirror Image", charges: 1 },
    { spell: "Phantom Steed", charges: 1 },
    { spell: "Speak with Dead", charges: 1 },
    { spell: "Spirit Guardians", charges: 2, dc: 17 },
  ];

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    return [
      offMidiHitPath(itemFeature(PikeOfTheForgottenLegion.SPECTRAL, {
        condition: "Once on each of your turns when you hit a creature with the pike. No effect on Undead",
        targetCreature: true,
        rangeSpecial: "The creature hit",
        duration: { value: "1", units: "round" },
        effects: true,
      })),
      offMidiHitPath(itemProperty(PikeOfTheForgottenLegion.PHALANX, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        activationType: "action",
        condition: "Point the pike forward: five spectral warriors march in a Line in a direction you choose. Undead succeed automatically. Apply Haunted only to creatures that fail",
        save: { ability: ["int"], formula: "17" },
        damageParts: [
          DDBEnricherData.basicDamagePart({ number: 3, denomination: 10, type: "necrotic" }),
          DDBEnricherData.basicDamagePart({ number: 3, denomination: 10, type: "psychic" }),
        ],
        onSave: "half",
        template: { type: "line", size: "50", width: "25" },
        range: { value: null, units: "self" },
        charges: "3",
        data: { duration: { value: "1", units: "round", special: "", override: true } },
      })),
      ...castFallbacks(PikeOfTheForgottenLegion.CASTS).map(offMidiHitPath),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (this.stopDefaultActivity) return [];
    return [{
      name: "Pike of the Forgotten Legion: Haunted",
      activitiesMatch: [PikeOfTheForgottenLegion.SPECTRAL, PikeOfTheForgottenLegion.PHALANX],
      ac5eChanges: [
        DDBEnricherData.ChangeHelper.ac5eChange(
          "opponentId === effectOriginTokenId",
          20,
          "flags.automated-conditions-5e.attack.disadvantage",
        ),
      ],
      // the spectral warrior has no effect against Undead
      data: {
        system: {
          conditions: DDBEnricherData.ChangeHelper.conditions({ o: "NOT", v: { k: "details.type.value", o: "exact", v: "undead" } }),
        },
      },
      options: {
        transfer: false,
        durationSeconds: 6,
        expiry: "sourceStart",
        description: "Haunted by a spectral warrior: Disadvantage on attack rolls against the pike's wielder until the start of their next turn.",
      },
    }];
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, Object.fromEntries(PikeOfTheForgottenLegion.CASTS.map((cast) => [cast.spell, { dc: 17 }])));
    dropCastFallbacks(this, PikeOfTheForgottenLegion.CASTS.map((cast) => cast.spell));
  }

}
