import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import { itemActivity } from "./_ItemActivities";
import { activityAttack, activityDuration, activityRange, activityRoll, activitySave, damagePatch, feetRange, instantDuration, specialActivation, specialRange, targetPatch, templatePatch } from "../data/ActivityShapes";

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
        activationOverride: specialActivation(condition),
        // measured from where the die came to rest, not from the thrower
        rangeOverride: specialRange(range),
        targetOverride: targetPatch({ type: "creature", count: "1", override: true }),
      },
      overrides: {
        noConsumeTargets: true,
        allowCritical: true,
        noeffect: false,
        data: {
          attack: activityAttack({ ability: "none", bonus: "5", flat: true, type, classification: "spell" }),
          damage: damagePatch({ includeBase: false, parts }),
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
        roll: activityRoll({ formula: "1d12", name: "Doom Roll" }),
        range: feetRange("60"),
        target: targetPatch({
          type: "space",
          count: "1",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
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
        range: activityRange({ units: "touch", value: "" }),
        duration: activityDuration({ units: "hour", value: "1" }),
      },
    });
    return [
      itemActivity("1-2: Explosion", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        activationCondition: "The die explodes and is destroyed",
        noTemplate: false,
        data: {
          save: activitySave({ ability: ["dex"], dc: "13" }),
          damage: damagePatch({ onSave: "half", parts: force }),
          range: specialRange("The die"),
          target: targetPatch({
            type: "creature",
            count: "",
            choice: false,
            special: "",
            template: templatePatch({ count: "1", contiguous: false, type: "radius", size: "20", units: "ft" }),
            override: true,
          }),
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
          duration: activityDuration({ units: "minute", value: "10" }),
          range: specialRange("The die"),
          target: targetPatch({
            type: "",
            count: "",
            choice: false,
            special: "",
            template: templatePatch({ count: "1", contiguous: false, type: "sphere", size: "15", units: "ft" }),
            override: true,
          }),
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
