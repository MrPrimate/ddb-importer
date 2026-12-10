import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { durationPatch, instantDuration } from "../data/ActivityShapes";

/**
 * Gnomengarde Grenade: a bonus action arms it, an action hurls it up to 120 feet, and it explodes
 * at the end of your turn. Every creature within 60 feet makes a DC 15 Dexterity save (8d6 fire,
 * half on a success) and a DC 15 Constitution save (8d6 thunder and stunned until the end of its
 * next turn, half and not stunned on a success), and the thrower rolls three times on the wand of
 * wonder table, rerolling duplicates. The parser builds the fire save as a bonus action and the
 * thunder one with the weapon's damage, a single target and scaling dice. The fire save is the
 * throw and its placement; the thunder save follows on the same creatures, and the spent grenade
 * is removed by hand.
 */
export default class GnomengardeGrenade extends DDBEnricherData {

  static FIRE = "Fire Damage";

  static THUNDER = "Thunder Damage";

  static CONDITION = "Hurl the armed grenade up to 120 feet; it explodes at the end of your turn, affecting every creature within 60 feet of it";

  /** The explosion's activation, range and area, shared by both saves. */
  static get explosion(): Partial<I5eActivity> {
    return {
      activation: { type: "action", value: 1, condition: GnomengardeGrenade.CONDITION, override: true },
      range: { value: "120", units: "ft", special: "", override: true },
      target: {
        override: true,
        prompt: true,
        affects: { count: "", type: "creature", choice: false, special: "" },
        template: { count: "1", contiguous: false, type: "sphere", size: "60", width: "", height: "", units: "ft" },
      },
      duration: instantDuration(),
    } as Partial<I5eActivity>;
  }

  override get activity(): IDDBActivityData {
    return {
      noeffect: true,
      data: {
        name: GnomengardeGrenade.FIRE,
        ...GnomengardeGrenade.explosion,
        damage: {
          onSave: "half",
          includeBase: false,
          parts: [DDBEnricherData.basicDamagePart({ number: 8, denomination: 6, type: "fire" })],
        },
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      activityMatch: GnomengardeGrenade.THUNDER,
      options: {
        transfer: false,
        durationSeconds: null,
        expiry: "targetEnd",
        description: "Stunned until the end of its next turn.",
      },
      statuses: ["Stunned"],
    }];
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: GnomengardeGrenade.THUNDER,
          type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        },
        build: {
          generateSave: true,
          // the thunder grenade calls for a Constitution save, the fire one Dexterity
          saveOverride: { ability: ["con"], dc: { calculation: "", formula: "15" } },
          generateDamage: true,
          onSave: "half",
          damageParts: [DDBEnricherData.basicDamagePart({ number: 8, denomination: 6, type: "thunder" })],
          // the same explosion as Fire Damage: no second throw or placement, rolled against the
          // creatures the fire save caught. Built rather than set in data: the parser's activities
          // share their activation, range and target objects, so a data merge would retime the
          // fire save too.
          generateActivation: true,
          activationOverride: { type: "special", value: null, condition: "The same explosion: each creature that made the Fire Damage save" },
          generateRange: true,
          rangeOverride: { override: true, value: null, units: "spec", special: "" },
          generateTarget: true,
          targetOverride: {
            override: true,
            affects: { count: "", type: "creature", choice: false, special: "Each creature within 60 feet of the grenade when it explodes" },
            template: {},
          } as IDDBActivityBuild["targetOverride"],
          generateDuration: true,
          durationOverride: durationPatch({ units: "inst", value: "", override: true }),
        },
        overrides: {
          noTemplate: true,
          data: { damage: { includeBase: false } } as Partial<I5eActivity>,
        },
      },
      itemFeature("Arm the Grenade", {
        activationType: "bonus",
        condition: "Turn the special key; the grenade explodes within seconds, and at once if placed in an extradimensional space or its holder teleports",
      }),
      itemFeature("Wand of Wonder Effects", {
        condition: "When the grenade explodes; roll three times, rerolling duplicates. A targeted effect affects every creature within 60 feet of the grenade, and one that would affect the wand's wielder affects the creature closest to the grenade instead. Exploding in an extradimensional space or by teleport affects only creatures within 30 feet of each end",
        roll: { formula: "1d100", name: "Wand of Wonder table" },
      }),
    ];
  }

}
