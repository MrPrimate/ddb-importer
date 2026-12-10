import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import { itemActivity } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

const INSTANT = instantDuration();

/**
 * Dodecahedron of Doom (Waterdeep: Dungeon of the Mad Mage): hurled up to 60 feet as an action, it
 * rolls on its d12 table when it comes to rest. Hurl rolls the d12; each result is its own activity:
 * the 1-2 explosion (each creature within 20 feet, DC 13 Dexterity, 9d8 force, half on a success;
 * the die is destroyed, by hand), ray of frost (the 10-foot slow) and shocking grasp (no reactions)
 * at +5 to hit (the die's own cantrips, 1d8), and 1d10 temporary hit points for the next creature to
 * touch it (their hour is by hand). Light (3-4) is a reminder (the die is not a token to light) and
 * darkness (9-10) a 15-foot sphere for 10 minutes. Destroying the die after the explosion is by
 * hand: only a consumable can destroy itself, and the die is equipment.
 */
export default class DodecahedronOfDoom extends DDBEnricherData {

  static RAY = "5-6: Ray of Frost";

  static GRASP = "7-8: Shocking Grasp";

  #spellAttack(name: string, type: "ranged" | "melee", damageType: string, condition: string, range: string): IDDBAdditionalActivity {
    const parts = [DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, types: [damageType] })];
    return {
      init: { name, type: DDBEnricherData.ACTIVITY_TYPES.ATTACK, id: utils.namedIDStub(name, { prefix: "ddbItem" }) },
      build: {
        generateAttack: true,
        generateDamage: true,
        generateActivation: true,
        generateConsumption: false,
        generateRange: true,
        generateTarget: true,
        includeBaseDamage: false,
        damageParts: parts,
        activationOverride: { type: "special", value: null, condition },
        // measured from where the die came to rest, not from the thrower
        rangeOverride: { override: true, value: null, units: "spec", special: range },
        targetOverride: { override: true, affects: { count: "1", type: "creature" }, template: {} },
      },
      overrides: {
        noConsumeTargets: true,
        allowCritical: true,
        noeffect: false,
        data: {
          attack: { ability: "none", bonus: "5", flat: true, type: { value: type, classification: "spell" } },
          damage: { includeBase: false, parts },
          duration: INSTANT,
        },
      },
    };
  }

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Hurl",
      activationType: "action",
      activationCondition: "Up to 60 feet; it must roll at least 10 feet, then resolve the d12 result",
      overrideActivation: true,
      noConsumeTargets: true,
      noTemplate: true,
      noeffect: true,
      data: {
        roll: { formula: "1d12", prompt: false, visible: true, name: "Doom Roll" },
        range: { value: "60", units: "ft", special: "", override: true },
        target: { override: true, affects: { type: "space", count: "1", choice: false, special: "" }, template: { type: "", size: "", units: "ft", count: "", contiguous: false } },
        duration: INSTANT,
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const force = [DDBEnricherData.basicDamagePart({ number: 9, denomination: 8, types: ["force"] })];
    const tempHp = itemActivity("11-12: Temporary Hit Points", DDBEnricherData.ACTIVITY_TYPES.HEAL, {
      activationCondition: "The next creature to touch the die",
      targetType: "creature",
      targetCount: 1,
      data: {
        healing: DDBEnricherData.basicDamagePart({ number: 1, denomination: 10, types: ["temphp"] }),
        range: { value: "", units: "touch", special: "", override: true },
        duration: { value: "1", units: "hour", special: "", override: true },
      },
    });
    return [
      itemActivity("1-2: Explosion", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        activationCondition: "The die explodes and is destroyed",
        noTemplate: false,
        data: {
          save: { ability: ["dex"], dc: { calculation: "", formula: "13" } },
          damage: { onSave: "half", parts: force },
          range: { value: null, units: "spec", special: "The die", override: true },
          target: {
            override: true,
            affects: { type: "creature", count: "", choice: false, special: "" },
            template: { type: "radius", size: "20", units: "ft", count: "1", contiguous: false },
          },
          duration: INSTANT,
        },
      }, {
        generateDamage: true,
        damageParts: force,
      }),
      itemActivity("3-4: Light", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationCondition: "The die casts light on itself until a creature touches it (place the light by hand)",
      }),
      this.#spellAttack(DodecahedronOfDoom.RAY, "ranged", "cold", "At a random creature within 60 feet of the die without total cover", "60 feet from the die"),
      this.#spellAttack(DodecahedronOfDoom.GRASP, "melee", "lightning", "On the next creature that touches the die; Advantage if it wears metal armor", "A creature touching the die"),
      itemActivity("9-10: Darkness", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationCondition: "The die casts darkness on itself",
        noTemplate: false,
        data: {
          duration: { value: "10", units: "minute", special: "", override: true },
          range: { value: null, units: "spec", special: "The die", override: true },
          target: {
            override: true,
            affects: { type: "", count: "", choice: false, special: "" },
            template: { type: "sphere", size: "15", units: "ft", count: "1", contiguous: false },
          },
        },
      }),
      {
        ...tempHp,
        build: {
          ...tempHp.build,
          generateHealing: true,
          healingPart: DDBEnricherData.basicDamagePart({ number: 1, denomination: 10, types: ["temphp"] }),
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Ray of Frost",
      activityMatch: DodecahedronOfDoom.RAY,
      options: { transfer: false, expiry: "sourceStart", description: "Speed reduced by 10 feet until the start of the thrower's next turn (the die has no turn)." },
      changes: [DDBEnricherData.ChangeHelper.movementBonusChange("-10", 20)],
    }, {
      // the 2014 shocking grasp the die casts
      name: "Shocked: No Reactions",
      activityMatch: DodecahedronOfDoom.GRASP,
      options: { transfer: false, expiry: "targetStart" },
      midiChanges: [DDBEnricherData.ChangeHelper.midiNoReactionsChange()],
      ac5eChanges: [DDBEnricherData.ChangeHelper.ac5eNoReactionsChange()],
    }];
  }

}
