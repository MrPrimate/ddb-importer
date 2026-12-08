import { DICTIONARY } from "../../../config/_module";
import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemActivityId, itemFeature, itemProperty } from "./_ItemActivities";
import SRDSummonItem from "./SRDSummonItem";

/**
 * Iggwilv's Cauldron (The Wild Beyond the Witchlight), an artifact: the root and the gold and iron
 * forms (only Iggwilv or Baba Yaga changes the form, so each record keeps its own; the root has
 * both). A Humanoid attuning saves (DC 15 Constitution) or is aged to decrepitude: half speed and
 * Disadvantage on attacks, checks and saves. Gold: stew, a fortifying elixir (10 temporary hit
 * points, once per dawn), a scrying focus and a broom of flying (once per dawn). Iron: a swarm of
 * bats that obeys you (once per dawn, the SRD summon table's swarm of bats), blood that puts
 * Humanoids to sleep for an hour (once per dawn), a wand of polymorph (once per 8 days: 8 uses
 * regaining one a day, all spent) and freezing time within 1,000 feet. Each
 * property has its own use; the item keeps none. The random artifact properties come from the
 * artifact property tables when munched.
 */
export default class IggwilvsCauldron extends SRDSummonItem {

  get form(): "gold" | "iron" | null {
    const name = this.ddbName;
    if ((/\(Gold\)/i).test(name)) return "gold";
    if ((/\(Iron\)/i).test(name)) return "iron";
    return null;
  }

  // the gold form has no swarm of bats
  override get entry(): ISRDItemSummon | null {
    return this.form === "gold" ? null : super.entry;
  }

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
      name: "Attunement: Decrepitude",
      activationType: "special",
      activationCondition: "A Humanoid attuning to the cauldron (not a coven of three hags); only wish or divine intervention reverses it, and the creature dies of age in 3d8 days",
      noConsumeTargets: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        // made as the creature attunes, so usable before the item is attuned
        visibility: { requireMagic: false },
        duration: { value: "", units: "perm", special: "", override: true },
        save: { ability: ["con"], dc: { calculation: "", formula: "15" } },
        damage: { onSave: "none", parts: [] },
      },
    };
  }

  /** Each property has its own use. */
  override get override(): IDDBOverrideData {
    return {
      uses: { max: "", spent: 0, recovery: [], autoDestroy: false },
    };
  }

  get goldActivities(): IDDBAdditionalActivity[] {
    const elixir = itemProperty("Fortifying Elixir", DDBEnricherData.ACTIVITY_TYPES.HEAL, {
      activationType: "minute",
      condition: "Wine stirred for 10 minutes fortifies up to four people per gallon; what isn't drunk within 1 hour vanishes",
      targetCount: "",
      range: { value: null, units: "spec" },
      uses: { max: "1", period: "dawn" },
      noeffect: true,
      data: { duration: { value: "", units: "inst", special: "", override: true } },
    });
    return [
      itemFeature("Hearty Stew", {
        activationType: "minute",
        condition: "Water stirred for 1 minute becomes one meal for up to four people per gallon",
      }),
      {
        ...elixir,
        build: {
          ...elixir.build,
          activationOverride: { type: "minute", value: 10, condition: elixir.build?.activationOverride?.condition ?? "" },
          generateHealing: true,
          healingPart: DDBEnricherData.basicDamagePart({ bonus: "10", types: ["temphp"] }),
        },
      },
      itemFeature("Scrying Focus", {
        condition: "Filled with 90 gallons of water and 10 of wine: a scrying spell using it as the focus has the target fail its save and works across planes; the liquid then vanishes",
      }),
      itemFeature("Broom of Flying", {
        condition: "Dip an ordinary broom's bristles in the water-filled cauldron: it becomes a broom of flying for 3 days",
        period: "dawn",
        duration: { value: "3", units: "day" },
      }),
    ];
  }

  get ironActivities(): IDDBAdditionalActivity[] {
    // the table's swarm of bats summon, once per dawn on its own use
    const recovery: I5eSystemLimitedUses["recovery"] = [{ period: "dawn", type: "recoverAll", formula: "" }];
    const bats = (super.additionalActivities ?? []).map((summon): IDDBAdditionalActivity => ({
      ...summon,
      // the id the activity had before it was the table's summon, so world copies keep it
      init: summon.init ? { ...summon.init, id: itemActivityId(summon.init.name) } : undefined,
      overrides: {
        ...summon.overrides,
        // the table's item-use target is replaced by the activity's own use
        noConsumeTargets: true,
        addActivityConsume: true,
        data: { ...summon.overrides?.data, uses: { spent: 0, max: "1", recovery } },
      },
    }));
    return [
      ...bats,
      itemActivity("Blood Sleep", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationType: "minute",
        activationValue: 1,
        activationCondition: "Stir at least 1 gallon of blood: Humanoids within 100 feet per gallon (resize the area for more) fall unconscious, except those attuned or immune to being charmed",
        addActivityConsume: true,
        noConsumeTargets: false,
        noeffect: false,
        data: {
          uses: { spent: 0, max: "1", recovery: [{ period: "dawn", type: "recoverAll", formula: "" }] },
          duration: { value: "1", units: "hour", special: "", override: true },
          range: { value: null, units: "self", special: "", override: true },
          target: {
            override: true,
            affects: { count: "", type: "creature", choice: true, special: "Humanoids not attuned to the cauldron or immune to being charmed" },
            template: { count: "", contiguous: false, type: "radius", size: "100", width: "", height: "", units: "ft" },
          },
        },
      }),
      itemActivity("Wand of Polymorph", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationCondition: "A dead frog or toad tied to a branch dipped in the water-filled cauldron: a wand of polymorph with 3 charges that can't recharge",
        addActivityConsume: true,
        activityConsumeValue: "8",
        noConsumeTargets: false,
        data: {
          // once per 8 days: eight uses regaining one a day, all spent by the property
          uses: { spent: 0, max: "8", recovery: [{ period: "day", type: "formula", formula: "1" }] },
          duration: { value: "", units: "inst", special: "", override: true },
        },
      }),
      itemActivity("Freeze Time", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationType: "minute",
        activationValue: 1,
        activationCondition: "Touch it with a unicorn's horn while reciting \"The Witch Queen's Cauldron\": everyone within 1,000 feet not attuned to it is frozen in time. Repeating it, destroying the cauldron or sending it to another plane ends it for all; an antimagic field or a unicorn's horn frees only the creature it touches",
        noeffect: false,
        data: {
          duration: { value: "", units: "perm", special: "", override: true },
          range: { value: null, units: "self", special: "", override: true },
          target: {
            override: true,
            affects: { count: "", type: "creature", choice: true, special: "Creatures not attuned to the cauldron" },
            template: { count: "", contiguous: false, type: "radius", size: "1000", width: "", height: "", units: "ft" },
          },
        },
      }),
    ];
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const form = this.form;
    return [
      ...(form !== "iron" ? this.goldActivities : []),
      ...(form !== "gold" ? this.ironActivities : []),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const abilities = DICTIONARY.actor.abilities.map((ability) => ability.value);
    const form = this.form;
    const ironEffects: IDDBEffectHint[] = [
      {
        name: "Blood Sleep: Unconscious",
        activityMatch: "Blood Sleep",
        statuses: ["Unconscious"],
        daeSpecialDurations: ["isDamaged"],
        options: {
          transfer: false,
          durationSeconds: 3600,
          description: "Unconscious for 1 hour; taking damage, or an action to shake or slap the creature, wakes it.",
        },
      },
      {
        name: "Frozen in Time",
        activityMatch: "Freeze Time",
        statuses: ["Incapacitated"],
        // can't move and can't be harmed
        changes: [
          helper.movementMultiplierChange("0"),
          helper.addChange("ALL", 20, "system.traits.di.value"),
        ],
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: null,
          description: "Frozen in time: incapacitated, can't move or speak, doesn't age, can't be moved, harmed or affected by magic, and other effects are suppressed.",
        },
      },
    ];
    return [
      {
        name: "Decrepit",
        activityMatch: "Attunement: Decrepitude",
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: null,
          description: "Aged to decrepitude: speed halved, sight and hearing limited to 30 feet, and Disadvantage on ability checks, attack rolls and saving throws. Only a wish spell or divine intervention reverses it.",
        },
        changes: [
          helper.movementMultiplierChange("0.5"),
          // vision and hearing only (not tremorsense), after any effect that grants or raises a sense
          ...DICTIONARY.actor.senses.filter((sense) => !["Unknown", "Tremorsense"].includes(sense.name)).map((sense) =>
            helper.downgradeChange(30, 50, `system.attributes.senses.ranges.${sense.name.toLowerCase()}`),
          ),
          helper.disadvantageAttackChange(),
          // per ability: the actor-level check and save modes do nothing on an actor with no stored rolls.ability
          ...abilities.map((ability) => helper.disadvantageAbilityCheckChange(ability)),
          ...abilities.map((ability) => helper.disadvantageAbilitySaveChange(ability)),
          helper.disadvantageDeathSaveChange(),
          helper.concentrationRollModeChange(helper.DISADVANTAGE),
        ],
        // the token's own sight too
        tokenChanges: [
          helper.tokenChange("token.sight.range", "downgrade", 30, 50),
          // Foundry sees lit targets through light perception, not the sight range
          helper.tokenChange("token.detectionModes.lightPerception.range", "downgrade", 30, 50),
          // Foundry seeds basic sight's range before token effects apply; the special vision modes
          // (see invisibility, truesight, blindsight) test their own ranges; tremorsense is left alone
          ...["basicSight", "seeInvisibility", "seeAll", "blindsight"].map((mode) =>
            helper.tokenChange(`token.detectionModes.${mode}.range`, "downgrade", 30, 50),
          ),
        ],
      },
      ...(form !== "gold" ? ironEffects : []),
    ];
  }

}
