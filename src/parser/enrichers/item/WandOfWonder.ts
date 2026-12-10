import DDBEnricherData from "../data/DDBEnricherData";
import {
  itemActivity,
  itemActivityId,
  itemCast,
  itemFeature,
  itemProperty,
  itemText,
  setItemCastDetails,
  setItemCastUses,
  shippedItemSpellNames,
} from "./_ItemActivities";
import { lastChargeCheck } from "./_LastChargeCheck";
import SRDSummonItem from "./SRDSummonItem";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Wand of Wonder: "Use Wand" spends the charge (an action, a target or point within 120 feet) and
 * rolls the d100 on the effects table. Each result is its own activity that spends nothing, as the
 * charge is already spent: the spell results are casts at DC 15, and the others carry the text's
 * save, damage, area and conditions per printing (the 2014 rain, butterflies and grass are areas
 * centred on the target; the 2024 rain and butterflies are cylinders and the grass a circle). The
 * description's table names its spells only as results, so when DDB ships no item spells the casts
 * of the ones the text names are built here. The creature result summons a rhinoceros, elephant or
 * rat that is not under your control, from the SRD item summon table's entry (this extends its
 * enricher for the summon profiles).
 * Spending the last charge calls for the d20 destruction check.
 */
export default class WandOfWonder extends SRDSummonItem {

  static RESULT_ACTIVATION = { type: "special" as const, value: null, condition: "A Use Wand result: cast when the d100 roll gives this spell" };

  static SPELLS = [
    "Darkness",
    "Detect Thoughts",
    "Enlarge/Reduce",
    "Faerie Fire",
    "Fireball",
    "Gust of Wind",
    "Invisibility",
    "Lightning Bolt",
    "Polymorph",
    "Slow",
    "Stinking Cloud",
  ];

  static USE = "Use Wand";

  static BURST = "Burst of Colorful Light";

  static PETRIFY = "Petrification";

  static AWESTRUCK = "Awestruck";

  /** A fresh instantaneous duration: activities must not share one object. */
  static instant(): I5eActivityDuration {
    return instantDuration();
  }

  // the parsed table save leaks its Blinded status onto every activity; the results carry their own
  override get clearAutoStatusEffect(): boolean {
    return true;
  }

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: WandOfWonder.USE,
      type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
      activationType: "action",
      activationValue: 1,
      overrideActivation: true,
      activationCondition: "",
      addItemConsume: true,
      itemConsumeValue: "1",
      noTemplate: true,
      noeffect: true,
      overrideRange: true,
      rangeType: "ft",
      rangeValue: 120,
      data: {
        target: {
          override: true,
          affects: this.is2014
            ? { count: "1", type: "any", choice: false, special: "A creature, an object or a point in space" }
            : { count: "1", type: "space", choice: false, special: "A point, the origin of the effect" },
          template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
        } as I5eActivity["target"],
        roll: { prompt: false, visible: true, formula: "1d100", name: "Wand of Wonder Effect" },
        duration: WandOfWonder.instant(),
      },
    };
  }

  /** A table result that marks out an area: a utility whose template is the area, centred within 120 feet. */
  static areaResult(
    name: string,
    condition: string,
    template: Partial<I5eActivityTarget["template"]>,
    duration: Partial<I5eActivityDuration>,
  ): IDDBAdditionalActivity {
    return itemActivity(name, DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
      noTemplate: false,
      data: {
        duration: { value: "", units: "inst", special: "", ...duration, override: true },
      },
    }, {
      activationOverride: { type: "special", value: null, condition },
      rangeOverride: { override: true, value: "120", units: "ft", special: "" },
      targetOverride: {
        override: true,
        affects: { count: "", type: "", choice: false },
        template: { count: "1", contiguous: false, width: "", height: "", units: "ft", ...template },
      } as IDDBActivityBuild["targetOverride"],
    });
  }

  /** The animal or creature result: the summon table's rhinoceros, elephant and rat, acting on their own. */
  creatureResult(): IDDBAdditionalActivity {
    const name = this.is2014 ? "Animal Appears" : "Creature Appears";
    const condition = this.is2014
      ? "Roll d100: 01-25 a rhinoceros, 26-50 an elephant, 51-100 a rat appears in the unoccupied space nearest the target. It isn't under your control and acts as it normally would"
      : "Roll 1d4: 1 a rhinoceros, 2 an elephant, 3-4 a rat appears in an unoccupied space as close to the point as possible. It isn't under your control, acts as it normally would, and disappears after 1 hour or at 0 Hit Points";
    return {
      init: { name, type: DDBEnricherData.ACTIVITY_TYPES.SUMMON, id: itemActivityId(name) },
      build: {
        generateSummon: true,
        generateActivation: true,
        generateRange: true,
        generateConsumption: false,
        activationOverride: { type: "special", value: null, condition },
        rangeOverride: { override: true, value: "120", units: "ft", special: "" },
      },
      overrides: {
        noConsumeTargets: true,
        noTemplate: true,
        noeffect: true,
        // the table entry is uncontrolled, so the creature keeps its own disposition
        profileKeys: this.profileKeys,
        summons: this.summons,
        data: {
          duration: this.is2014
            ? { value: "", units: "perm", special: "", override: true }
            : { value: "1", units: "hour", special: "", override: true },
        } as Partial<I5eActivity>,
      },
    };
  }

  /** The table results that are not a spell cast, for this printing. */
  resultActivities(): IDDBAdditionalActivity[] {
    const is2014 = Boolean(this.is2014);
    const awestruck = itemFeature(WandOfWonder.AWESTRUCK, {
      condition: is2014
        ? "You are stunned until the start of your next turn, believing something awesome just happened"
        : "Nothing happens at the point; you have the Stunned condition until the start of your next turn, believing something awesome just happened",
      duration: { value: "", units: "spec", special: "Until the start of your next turn" },
      effects: true,
    });
    const psychic = itemProperty("Psychic Backlash", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
      damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, types: ["psychic"] })],
      condition: is2014
        ? "The detect thoughts result when you didn't target a creature: you take the damage instead"
        : "Nothing happens at the point; instead you take the damage",
      selfTarget: true,
      noeffect: true,
      data: { duration: WandOfWonder.instant() },
    });
    const gems = itemProperty("Stream of Gems", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
      damageParts: [DDBEnricherData.basicDamagePart({ customFormula: "1d4 * 10", types: ["bludgeoning"] })],
      condition: "1d4 x 10 gems worth 1 gp each shoot from the wand's tip: each deals 1 bludgeoning damage, the total divided equally among all creatures in the line",
      template: { type: "line", size: "30", width: "5" },
      range: { value: null, units: "self" },
      noeffect: true,
      data: { duration: WandOfWonder.instant() },
    });
    const burst = itemProperty(WandOfWonder.BURST, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
      save: { ability: ["con"], formula: "15" },
      condition: is2014
        ? "Shimmering light extends from you: you and each creature in the area that can see must save or be blinded"
        : "Nothing happens at the point; shimmering light extends from you, and each creature in the area must save or have the Blinded condition",
      template: { type: "radius", size: "30" },
      range: { value: null, units: "self" },
      data: { duration: { value: "1", units: "minute", special: "", override: true } },
    });
    const petrify = itemProperty(WandOfWonder.PETRIFY, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
      save: { ability: ["con"], formula: "15" },
      condition: is2014
        ? "The creature you targeted, or you if you didn't target one. Failing by 5 or more petrifies it instantly; any other failure restrains it as it begins to turn to stone, repeating the save at the end of its next turn (petrified on a failure, ends on a success)"
        : "The creature closest to the point. On a failure it is restrained as it begins to turn to stone and repeats the save at the end of its next turn: petrified on a failure, the effect ends on a success",
      template: "creature",
      range: { value: "120", units: "ft" },
      data: { duration: { value: "", units: "spec", special: "Until freed by greater restoration or similar magic", override: true } },
    });
    const ethereal = itemFeature("Object Vanishes", {
      condition: `An object of the ${is2014 ? "GM" : "DM"}'s choice within 120 feet of the ${is2014 ? "target" : "point"}, neither worn nor carried and no larger than 10 feet in any dimension, disappears into the Ethereal Plane${is2014 ? "" : "; if there is none, nothing happens"}`,
      range: { value: "120", units: "ft" },
    });
    const leaves = itemFeature("Leaves Sprout", {
      condition: is2014
        ? "Leaves grow from the target, or from the creature nearest the point you chose; unless picked off they turn brown and fall off"
        : "Leaves grow from the creature nearest to the point; unless picked off they turn brown and fall off",
      range: { value: "120", units: "ft" },
      targetCreature: true,
      duration: { value: "24", units: "hour" },
    });

    if (is2014) {
      return [
        awestruck,
        psychic,
        WandOfWonder.areaResult("Heavy Rain", "Rain falls in a 60-foot radius centred on the target; the area is lightly obscured", { type: "sphere", size: "60" }, { units: "spec", special: "Until the start of your next turn" }),
        this.creatureResult(),
        WandOfWonder.areaResult("Cloud of Butterflies", "600 oversized butterflies fill a 30-foot radius centred on the target; the area is heavily obscured", { type: "sphere", size: "30" }, { value: "10", units: "minute" }),
        WandOfWonder.areaResult("Grass Grows", "Grass grows on the ground in a 60-foot radius centred on the target; grass already there grows to ten times its normal size and stays overgrown for 1 minute", { type: "circle", size: "60" }, { value: "1", units: "minute" }),
        ethereal,
        leaves,
        gems,
        burst,
        itemFeature("Blue Skin", {
          condition: "The target's skin turns bright blue, or the skin of the creature nearest the point you chose",
          range: { value: "120", units: "ft" },
          targetCreature: true,
          duration: { value: "", units: "spec", special: "1d10 days" },
          roll: { formula: "1d10", name: "Days Blue" },
        }),
        petrify,
      ];
    }
    return [
      awestruck,
      psychic,
      WandOfWonder.areaResult("Heavy Rain", "Rain falls in a 120-foot-high, 60-foot-radius cylinder centred on the point; the area is lightly obscured", { type: "cylinder", size: "60", height: "120" }, { value: "1", units: "minute" }),
      WandOfWonder.areaResult("Cloud of Butterflies", "600 oversized butterflies fill a 60-foot-high, 30-foot-radius cylinder centred on the point; the area is heavily obscured", { type: "cylinder", size: "30", height: "60" }, { value: "10", units: "minute" }),
      this.creatureResult(),
      WandOfWonder.areaResult("Grass Grows", "Grass covers a 60-foot-radius circle of ground centred as close to the point as possible; grass already there grows to ten times its normal size and stays overgrown for 1 minute", { type: "circle", size: "60" }, { value: "1", units: "minute" }),
      ethereal,
      leaves,
      burst,
      gems,
      petrify,
    ];
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const shipped = shippedItemSpellNames(this);
    const text = itemText(this).toLowerCase();
    const casts = WandOfWonder.SPELLS
      .filter((spell) => !shipped.includes(spell) && text.includes(spell.toLowerCase()))
      .map((spell) => itemCast(spell, { dc: 15 }));
    return [
      ...casts,
      ...this.resultActivities(),
      lastChargeCheck(),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Wand of Wonder: Awestruck",
        statuses: ["Stunned"],
        activityMatch: WandOfWonder.AWESTRUCK,
        options: {
          transfer: false,
          durationSeconds: 6,
          expiry: "turnStart",
          description: "Stunned until the start of your next turn, believing something awesome just happened.",
        },
      },
      {
        name: "Wand of Wonder: Blinded",
        statuses: ["Blinded"],
        activityMatch: WandOfWonder.BURST,
        options: {
          transfer: false,
          durationSeconds: 60,
          description: "Blinded for 1 minute. Repeat the Constitution saving throw at the end of each of your turns, ending the effect on a success.",
        },
      },
      {
        name: "Wand of Wonder: Turning to Stone",
        statuses: ["Restrained"],
        activityMatch: WandOfWonder.PETRIFY,
        options: {
          transfer: false,
          durationSeconds: null,
          description: "Restrained as you begin to turn to stone. Repeat the Constitution saving throw at the end of your next turn: on a failure you are petrified, on a success the effect ends.",
        },
      },
      {
        name: "Wand of Wonder: Petrified",
        statuses: ["Petrified"],
        activityMatch: WandOfWonder.PETRIFY,
        options: {
          transfer: false,
          durationSeconds: null,
          description: "Petrified until freed by the greater restoration spell or similar magic.",
        },
      },
    ];
  }

  // every spell is the table's result, paid for by Use Wand's charge, at the wand's DC 15: kept out
  // of the spellbook, where it would be a free cast that skips the roll
  override async cleanup(): Promise<void> {
    setItemCastUses(this.data, { unlimited: WandOfWonder.SPELLS });
    const result = { dc: 15, spellbook: false, activation: WandOfWonder.RESULT_ACTIVATION };
    setItemCastDetails(this.data, {
      ...Object.fromEntries(WandOfWonder.SPELLS.map((spell) => [spell, result])),
      // the result turns the wielder invisible, never another creature
      "Invisibility": {
        ...result,
        range: { value: "", units: "self" },
        target: { affects: { count: "1", type: "self", choice: false, special: "" }, template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft", stationary: false } },
      },
      // the 2024 table fixes the form; the 2014 one leaves it to the spell
      "Polymorph": {
        ...result,
        activation: { type: "special", value: null, condition: "A Use Wand result. Targets the creature closest to the point. Roll 1d4 for its new form: 1 a Black Bear, 2 a Giant Wasp, 3-4 a Frog" },
      },
    });
  }

}
