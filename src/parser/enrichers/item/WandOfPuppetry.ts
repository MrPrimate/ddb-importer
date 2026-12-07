import DDBEnricherData from "../data/DDBEnricherData";
import { castFallbacks, dropCastFallbacks, itemFeature, itemProperty, itemUses, setItemCastCharges } from "./_ItemActivities";
import { lastChargeCheck } from "./_LastChargeCheck";

/**
 * Wand of Puppetry (The Griffon's Saddlebag: Book Two): 7 charges, 1d6 + 1 back at dawn. Attach
 * Strings (an action and 1 charge per string, up to one per limb and the head) strings a humanoid
 * within 60 feet, offering an effect per strung place: a head (Disadvantage on Intelligence checks,
 * Perception and concentration saves), one leg (-15 feet of speed), both legs (-30 feet, Disadvantage
 * on Acrobatics and Dexterity saves) or an arm (a DC 16 Strength save to use it, Strung Arm). The
 * creature saves to break free at the end of each of its turns (Break Free, DDB's save); an action
 * forces it to drop what its strung arms hold (Drop Items) or to speak (Force Speech). Dominate person
 * costs 5 charges (DDB's cast, save DC 16). The d20 after the last charge: on a 1 the wand becomes
 * nonmagical.
 */
export default class WandOfPuppetry extends DDBEnricherData {

  static ATTACH = "Attach Strings";

  static CASTS = [{ spell: "Dominate Person", charges: 5, dc: 16 }];

  static STRENGTH_SAVE = { ability: ["str"], formula: "16" };

  override get activity(): IDDBActivityData {
    return {
      name: "Break Free",
      activationType: "special",
      activationCondition: "At the end of each of its turns, a strung creature can save: on a success it breaks free of and destroys any number of its strings",
      overrideActivation: true,
      noConsumeTargets: true,
      noTemplate: true,
      overrideTarget: true,
      targetType: "creature",
      targetCount: 1,
      overrideRange: true,
      rangeType: "spec",
      rangeSpecial: "A strung creature",
      data: {
        duration: { value: "", units: "inst", special: "", override: true },
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const strung = "A strung creature within 100 feet of you";
    const attach = itemFeature(WandOfPuppetry.ATTACH, {
      activationType: "action",
      charges: "1",
      condition: "A humanoid you can see: one invisible string per charge, each on a different limb or the head (count the target's limbs: five on a two-armed, two-legged humanoid). Apply an effect for each strung place; for legs, choose Strung Leg or Strung Legs. Midi-QOL applies the one effect you choose: apply the others from the chat card, or ask the GM to. A DC 16 Intelligence (Arcana) check sees the strings, and 10 slashing damage from a magical weapon attack (AC 10) cuts one",
      range: { value: "60", units: "ft" },
      targetCreature: true,
      duration: { value: "", units: "spec", special: "Until the creature breaks free or is more than 100 feet from you" },
      effects: true,
    });
    // one charge per string; the effects are alternatives, so midi asks which to apply
    attach.overrides = {
      ...attach.overrides,
      addScalingMode: "amount",
      addScalingFormula: "1",
      addConsumptionScalingMax: "@item.uses.value",
      data: { ...attach.overrides?.data, midiProperties: { chooseEffects: true } } as Partial<I5eActivity>,
    };
    const instant = { duration: { value: "", units: "inst", special: "", override: true } } as Partial<I5eActivity>;
    return [
      attach,
      itemProperty("Strung Arm", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: WandOfPuppetry.STRENGTH_SAVE,
        condition: "Each time a creature uses a strung arm or hand (a weapon attack, climbing, using an item): on a failure, the action, attack, check or save fails. With Advantage if the action needs more than one arm and only one of its arms is strung",
        range: { value: null, units: "spec", special: strung },
        noeffect: true,
        data: instant,
      }),
      itemProperty("Drop Items", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: WandOfPuppetry.STRENGTH_SAVE,
        activationType: "action",
        condition: "On a failure, the creature drops any number of items it holds in its strung arms or hands",
        range: { value: null, units: "spec", special: strung },
        noeffect: true,
        data: instant,
      }),
      itemFeature("Force Speech", {
        activationType: "action",
        condition: "On your turn, a creature with a strung head speaks a word or phrase of up to twenty-five words of your choice",
        targetCreature: true,
        rangeSpecial: strung,
      }),
      ...castFallbacks(WandOfPuppetry.CASTS.map((cast) => ({ ...cast, condition: "While holding the wand" }))),
      lastChargeCheck("After spending the last charge; on a 1, the wand becomes nonmagical: adjust it manually"),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const duration = { transfer: false, durationSeconds: null, expiry: null };
    const breakFree = "It can make a DC 16 Strength saving throw at the end of each of its turns to break free of its strings.";
    return [
      {
        name: "Wand of Puppetry: Strung Head",
        activityMatch: WandOfPuppetry.ATTACH,
        changes: [
          helper.abilityCheckRollModeChange("int", helper.DISADVANTAGE),
          helper.skillRollModeChange("prc", helper.DISADVANTAGE),
          helper.concentrationRollModeChange(helper.DISADVANTAGE),
        ],
        options: {
          ...duration,
          description: `A string on its head: Disadvantage on Intelligence checks, Wisdom (Perception) checks and saves to maintain concentration, and the wand's wielder can make it speak. ${breakFree}`,
        },
      },
      {
        name: "Wand of Puppetry: Strung Leg",
        activityMatch: WandOfPuppetry.ATTACH,
        changes: [helper.movementBonusChange("-15")],
        options: {
          ...duration,
          description: `A string on one leg: its speed is reduced by 15 feet. A flying creature whose speed falls to 0 descends 60 feet per round and takes no falling damage. ${breakFree}`,
        },
      },
      {
        name: "Wand of Puppetry: Strung Legs",
        activityMatch: WandOfPuppetry.ATTACH,
        changes: [
          helper.movementBonusChange("-30"),
          helper.skillRollModeChange("acr", helper.DISADVANTAGE),
          helper.abilitySaveRollModeChange("dex", helper.DISADVANTAGE),
        ],
        options: {
          ...duration,
          description: `A string on each leg: its speed is reduced by 15 feet per strung leg (30 feet for two; adjust for more legs), and it has Disadvantage on Dexterity (Acrobatics) checks and Dexterity saving throws. ${breakFree}`,
        },
      },
      {
        name: "Wand of Puppetry: Strung Arm",
        activityMatch: WandOfPuppetry.ATTACH,
        options: {
          ...duration,
          description: `A string on an arm or hand: a DC 16 Strength saving throw each time it uses it, or the action, attack, check or save fails, and a shield held in that arm gives no benefit. ${breakFree}`,
        },
      },
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, WandOfPuppetry.CASTS);
    dropCastFallbacks(this, WandOfPuppetry.CASTS.map((cast) => cast.spell));
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "7", [{ period: "dawn", type: "formula", formula: "1d6 + 1" }]);
  }

}
