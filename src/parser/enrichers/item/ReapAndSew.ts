import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import utils from "../../../lib/Utils";
import {
  dropCastFallbacks,
  itemFeature,
  itemProperty,
  offMidiHitPath,
  ownUseCastFallbacks,
  setItemCastUses,
  setItemSpellListAtWill,
} from "./_ItemActivities";

/**
 * Reap and Sew (The Griffon's Saddlebag: Book One): a +2 light crossbow dealing Force damage (DDB's) whose
 * bound bolt reloads itself, so it ignores Loading (the property removed), with the Mending cantrip at will
 * (DDB's cast, its charge cost removed, or a Cast Mending fallback where the spell is not found). 4 charges, 1d4 back at dawn (DDB's): a charge on a hit with the
 * bolt tethers a Large or smaller target near where it stands (Tether); moving more than 10 feet from that
 * point before the end of its next turn needs a DC 15 Strength save or its Speed drops to 0 until the start
 * of its next turn (Strain Against the Tether). Curse: a DC 12 Wisdom save as you try to begin a rest, or
 * you must craft for 1 hour first (Curse: Urge to Craft).
 */
export default class ReapAndSew extends WeaponProperties {

  static TETHER = "Tether";

  static STRAIN = "Strain Against the Tether";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    return [
      offMidiHitPath(itemFeature(ReapAndSew.TETHER, {
        activationType: "special",
        condition: "You hit a Large or smaller creature with the crossbow's special bolt: tether it to a point on the ground within 5 feet of it until the end of its next turn",
        targetCreature: true,
        rangeSpecial: "The creature hit",
        charges: "1",
        effects: true,
      })),
      offMidiHitPath(itemProperty(ReapAndSew.STRAIN, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        condition: "The tethered creature tries to move more than 10 feet away from the tether's point before the end of its next turn. Apply the effect only on a failure",
        save: { ability: ["str"], formula: "15" },
        range: { value: null, units: "spec", special: "The tethered creature" },
        data: { duration: { value: "1", units: "round", special: "", override: true } },
      })),
      offMidiHitPath(itemProperty("Curse: Urge to Craft", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        condition: "While cursed, you attempt to begin a Short or Long Rest. On a failure you must sew, knit, crochet or cross-stitch feverishly for at least 1 hour before you can rest",
        save: { ability: ["wis"], formula: "12" },
        selfTarget: true,
        noeffect: true,
        data: { duration: { value: "", units: "inst", special: "", override: true } },
      })),
      ...ownUseCastFallbacks([{ spell: "Mending", atWill: true, activation: { type: "minute", value: 1, condition: "" } }]).map(offMidiHitPath),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (this.stopDefaultActivity) return [];
    return [
      {
        name: "Reap and Sew: Tethered",
        activityMatch: ReapAndSew.TETHER,
        options: {
          transfer: false,
          durationSeconds: 6,
          expiry: "targetEnd",
          description: "Tethered to a point on the ground within 5 feet. Trying to move more than 10 feet from it before the end of your next turn needs a DC 15 Strength saving throw.",
        },
      },
      {
        name: "Reap and Sew: Held Fast",
        activityMatch: ReapAndSew.STRAIN,
        changes: [DDBEnricherData.ChangeHelper.movementMultiplierChange(0)],
        options: {
          transfer: false,
          durationSeconds: 6,
          expiry: "targetStart",
          description: "Speed 0 until the start of your next turn.",
        },
      },
    ];
  }

  // the bound bolt reloads itself after each attack
  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        const system = enricher.data.system as { properties?: string[] };
        system.properties = utils.removeFromProperties(system.properties ?? [], "lod");
      },
    };
  }

  override async cleanup(): Promise<void> {
    setItemCastUses(this.data, { unlimited: ["Mending"] });
    setItemSpellListAtWill(this, ["Mending"]);
    dropCastFallbacks(this, ["Mending"]);
  }

}
