import DDBEnricherData from "../data/DDBEnricherData";
import EffectGenerator from "../effects/EffectGenerator";
import utils from "../../../lib/Utils";
import { itemActivity, itemActivityId, itemCast, itemCastId, itemFeature, itemProperty } from "./_ItemActivities";
import { activityRange, durationPatch, instantDuration } from "../data/ActivityShapes";

interface IGorgetProperty {
  /** the character class (10th level) that unlocks the property */
  className: string;
  /** the property's name in the text */
  property: string;
  description: string;
  changes?: IActiveEffectChangeData[];
  tokenChanges?: IActiveEffectChangeData[];
  midiChanges?: IActiveEffectChangeData[];
  ac5eChanges?: IAC5eActiveEffectChangeData[];
  /** the property's actions and spells, riders of its enchantment */
  activities?: IDDBAdditionalActivity[];
}

interface IGorgetCastOptions {
  /** the activity's name and id stub, for a second cast of a spell (the spell name by default) */
  name?: string;
  /** the spell slot level it spends, or a higher one */
  slot?: number;
  /** the spellcasting ability it is cast with */
  ability?: string;
  activation?: I5eActivityActivation;
  overrides?: IDDBActivityData;
  data?: Partial<I5eActivity>;
}

/**
 * Gorget of the Holy Soldier: Resistance to Radiant damage while worn (DDB's effect), and one of
 * twelve properties, each for a wearer with 10 or more levels in its character class (or a feature
 * that ignores such requirements), chosen on first attunement. The choice is a self-enchantment with a
 * profile per class: the property's passive benefits are a transferring effect rider, and its actions
 * and spells are activity riders, so they only appear on the gorget once that profile is applied.
 * dnd5e gates a profile on character level only, so each profile needs character level 10 and the
 * wearer checks the levels in the matching character class. Prepared spells a property adds are
 * casts that spend the wearer's spell slots and appear in the spellbook; the sorcerer's cantrips are
 * at will.
 *
 * Not automated: the bigger Lay on Hands pool (another item's uses), Litany of Heaven's healing being
 * tied to Bardic Inspiration, Raise Dead's half hit points, seeing a mile, knowing when you hear a
 * lie, and the planetar's vines. Celestial Wards' Dexterity or Intelligence AC is both formulas, as
 * dnd5e takes the higher.
 */
export default class GorgetOfTheHolySoldier extends DDBEnricherData {

  static BASE_NAME = "Gorget of the Holy Soldier";

  static CHOOSE = "Holy Soldier Property";

  static END = "Change or End Holy Soldier Property";

  static LUMINOUS_SOUL = "Luminous Soul";

  static VERACIOUS_AWARENESS = "Pact of Veracious Awareness";

  static CELESTIAL_WINGS = "Celestial Wings";

  /**
   * The spells a property prepares or teaches are the wearer's own, so they keep their components
   * (an empty ignore list), unlike the item casts the importer strips them from; the quick Raise Dead
   * drops only its material component. Set in `cleanup`, as the factory refills an empty list.
   */
  static OWN_SPELL_IGNORED_PROPERTIES: Record<string, string[]> = {
    "Commune": [],
    "Dispel Evil and Good": [],
    "Raise Dead": [],
    "Raise Dead (Action)": ["material"],
    "Control Weather": [],
    "Insect Plague": [],
    "Light": [],
    "Dancing Lights": [],
    "Guiding Bolt": [],
    "Guiding Bolt (Sorcery Points)": [],
  };

  /** The enchantment profile granting a class's property. */
  static profileId(className: string): string {
    return utils.namedIDStub(`Gorget ${className}`, { prefix: "ench", postfix: "ef" });
  }

  /** The transferring effect, a rider of the class's profile, holding its passive benefits. */
  static propertyEffectId(className: string): string {
    return utils.namedIDStub(`Gorget ${className} Property`, { prefix: "ddb" });
  }

  /** A spell the property grants, cast from the gorget. */
  static cast(spell: string, { name, slot, ability, activation, overrides = {}, data = {} }: IGorgetCastOptions = {}): IDDBAdditionalActivity {
    const cast = itemCast(spell);
    const spellOverride = cast.build?.spellOverride;
    const activityName = name ?? spell;
    return {
      init: { name: activityName, type: DDBEnricherData.ACTIVITY_TYPES.CAST, id: itemCastId(activityName) },
      build: {
        ...cast.build,
        spellOverride: spellOverride ? { ...spellOverride, ...(ability ? { ability } : {}) } : spellOverride,
      },
      overrides: {
        ...cast.overrides,
        ...(slot !== undefined
          ? {
            addSpellSlotConsume: true,
            spellSlotConsumeTarget: `${slot}`,
            spellSlotConsumeValue: "1",
            addSpellSlotScalingMode: "level",
            // a cast spell scales only as its cast allows; a blank max offers every slot from the spell's level up
            addConsumptionScalingMax: "",
          }
          : {}),
        ...overrides,
        data: {
          ...(cast.overrides?.data ?? {}),
          ...(activation ? { activation: { ...activation, override: true } } : {}),
          ...data,
        },
      },
    };
  }

  /** The class feature holding each pool a property spends from. */
  static POOL_FEATURES: Record<string, { featureNames: string[]; className: string }> = {
    // DDB capitalises the 2024 feature "Lay On Hands"
    "feat:lay-on-hands": { featureNames: ["Lay on Hands", "Lay On Hands"], className: "Paladin" },
    "feat:sorcery-points": { featureNames: ["Font of Magic"], className: "Sorcerer" },
  };

  /**
   * Spends points from a pool feature of the wearer's (Lay on Hands, Sorcery Points), linked by its
   * identifier, when the imported character has that feature. dnd5e checks every activity's
   * consumption targets, hidden riders included, and warns on the sheet about each missing one, so
   * on any other character (and on a munched copy) the cost is left to the activation condition.
   */
  spendsPool(activity: IDDBAdditionalActivity, pool: string, value: string): IDDBAdditionalActivity {
    const feature = GorgetOfTheHolySoldier.POOL_FEATURES[pool];
    const hasPool = !this.ddbParser?.isMuncher && feature !== undefined
      && feature.featureNames.some((featureName) => this.hasClassFeature({ featureName, className: feature.className }));
    const { itemConsumeValue: _value, itemConsumeTargetName: _target, ...overrides } = activity.overrides ?? {};
    return {
      ...activity,
      overrides: hasPool
        ? { ...overrides, noConsumeTargets: true, addItemConsume: true, itemConsumeValue: value, itemConsumeTargetName: pool }
        : { ...overrides, noConsumeTargets: true, addItemConsume: false },
    };
  }

  get properties(): IGorgetProperty[] {
    const helper = DDBEnricherData.ChangeHelper;
    const instant: Partial<I5eActivity> = { duration: instantDuration() };
    return [
      {
        className: "Barbarian",
        property: "Investiture of the Planetar",
        description: "Your Strength score increases by 2, to a maximum of 26, and while you're raging, any creature you hit with a melee weapon attack takes an extra 1d6 radiant damage.",
        changes: [
          // an upgrade: an actor with no stored maximum would read 2 from an add
          helper.upgradeChange("26", 3, "system.abilities.str.max"),
          // before an item that sets the score (priority 3), which then applies to the raised score
          helper.clampedAddChange(2, 26, 1, "system.abilities.str.value"),
          helper.ruleBonusChange("damage", "1d6[radiant]", {
            conditions: [...helper.MELEE_WEAPON_ATTACK_FILTER, helper.statusFilter("raging")],
          }),
        ],
      },
      {
        className: "Bard",
        property: "Litany of Heaven",
        description: "You can speak and understand all languages. Whenever you give a creature a Bardic Inspiration die, that creature regains hit points equal to twice your Charisma modifier.",
        changes: [helper.unsignedAddChange("ALL", 20, "system.traits.languages.value")],
        activities: [this.litanyOfHeaven],
      },
      {
        className: "Cleric",
        property: "Divine Judge & Jury",
        description: "You always have commune, dispel evil and good, and raise dead prepared. Once per 7 days, when you cast raise dead with a spell slot, you can cast it as an action, with no material components, and it returns the target to life with half its maximum hit points.",
        activities: [
          GorgetOfTheHolySoldier.cast("Commune", { slot: 5, ability: "wis" }),
          GorgetOfTheHolySoldier.cast("Dispel Evil and Good", { slot: 5, ability: "wis" }),
          GorgetOfTheHolySoldier.cast("Raise Dead", { slot: 5, ability: "wis" }),
          GorgetOfTheHolySoldier.cast("Raise Dead", {
            name: "Raise Dead (Action)",
            slot: 5,
            ability: "wis",
            activation: {
              type: "action",
              value: 1,
              condition: "Once per 7 days (restore the use by hand): no material components, and the target returns to life with half its maximum hit points",
            },
            // 7 days is no dnd5e recovery period, so the use comes back by hand
            overrides: { addActivityConsume: true },
            data: { uses: { spent: 0, max: "1", recovery: [] } },
          }),
        ],
      },
      {
        className: "Druid",
        property: "Herald of Omens",
        description: "The gorget is covered in vines and leaves, and you always have control weather and insect plague prepared. As a bonus action you can summon a pair of white-feathered wings, giving you a flying speed of 60 feet until you're incapacitated, you die, or you dismiss them as a bonus action.",
        activities: [
          GorgetOfTheHolySoldier.cast("Control Weather", { slot: 8, ability: "wis" }),
          GorgetOfTheHolySoldier.cast("Insect Plague", { slot: 5, ability: "wis" }),
          itemFeature(GorgetOfTheHolySoldier.CELESTIAL_WINGS, {
            activationType: "bonus",
            condition: "Summon a pair of white-feathered wings: a flying speed of 60 feet. Dismiss them as a bonus action",
            duration: { value: "", units: "spec", special: "Until you're incapacitated, you die, or you dismiss them" },
            effects: true,
          }),
        ],
      },
      {
        className: "Fighter",
        property: "Unstoppable Legionnaire",
        description: "You can't be charmed or frightened, and you have resistance to bludgeoning, piercing, and slashing damage from nonmagical attacks.",
        changes: [
          helper.conditionImmunityChange("charmed"),
          helper.conditionImmunityChange("frightened"),
          helper.damageResistanceChange("bludgeoning"),
          helper.damageResistanceChange("piercing"),
          helper.damageResistanceChange("slashing"),
          helper.unsignedAddChange("mgc", 20, "system.traits.dr.bypasses"),
        ],
      },
      {
        className: "Monk",
        property: "Angelic Grace",
        description: "Your walking speed increases by 10 feet, you have advantage on ability checks to resist being grappled, and while you aren't wearing any armor you gain a +2 bonus to AC.",
        changes: [
          helper.addChange("10", 20, "system.attributes.movement.speeds.walk"),
          this.unarmoredAcBonus,
        ],
        ac5eChanges: [
          helper.ac5eChange("optin; name=Angelic Grace; description=Ability check to resist being grappled; skill.acr || skill.ath", 20, "flags.automated-conditions-5e.check.advantage"),
        ],
      },
      {
        className: "Paladin",
        property: "Caress of Life",
        description: "Your Lay on Hands pool increases by 10 hit points (raise the pool's maximum by hand). You can expend 10 hit points from the pool to end blindness, deafness, or paralysis on a creature, or 15 to end a curse on a creature or object, as if by remove curse.",
        activities: [
          this.spendsPool(itemFeature("Caress of Life", {
            activationType: "action",
            condition: "Expend 10 hit points from your Lay on Hands pool to end blindness, deafness, or paralysis on the creature",
            range: { value: "", units: "touch" },
            targetCreature: true,
            charges: "10",
          }), "feat:lay-on-hands", "10"),
          this.spendsPool(GorgetOfTheHolySoldier.cast("Remove Curse", {
            activation: { type: "action", value: 1, condition: "Expend 15 hit points from your Lay on Hands pool to end a curse on a creature or object" },
          }), "feat:lay-on-hands", "15"),
        ],
      },
      {
        className: "Ranger",
        property: "Sight of the Celestial Warden",
        description: "You have advantage on Wisdom (Perception) checks and truesight out to 15 feet, and you can see up to 1 mile away with no difficulty, discerning fine details as though from no more than 100 feet away.",
        changes: [
          helper.advantageSkillChange("prc"),
          helper.upgradeChange("15", 20, "system.attributes.senses.ranges.truesight"),
        ],
        tokenChanges: helper.detectionModeChanges("seeAll", 15),
      },
      {
        className: "Rogue",
        property: "Heavenly Messenger",
        description: "As a bonus action you can cast invisibility on yourself from the gorget, without concentration, once per short or long rest. You can speak telepathically to one creature at a time within 30 feet; it understands you only if you share a language.",
        changes: [helper.upgradeChange("30", 20, "system.traits.languages.communication.telepathy.value")],
        activities: [
          GorgetOfTheHolySoldier.cast("Invisibility", {
            activation: { type: "bonus", value: 1, condition: "Targeting only yourself; once per short or long rest" },
            overrides: { addActivityConsume: true },
            data: {
              uses: { spent: 0, max: "1", recovery: [{ period: "sr", type: "recoverAll", formula: "" }] },
              range: activityRange({ units: "self", value: "" }),
              target: {
                affects: { type: "self", count: "", choice: false, special: "" },
                template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
                override: true,
              },
            },
          }),
        ].map((activity) => this.ignoreConcentration(activity)),
      },
      {
        className: "Sorcerer",
        property: "Luminous Soul",
        description: "You learn light, dancing lights and guiding bolt, which don't count against your cantrips or spells known. You can cast guiding bolt by spending 2 sorcery points or a spell slot; cast with sorcery points, a target it hits must succeed on a Constitution save against your spell save DC or be blinded until the start of your next turn. When you cast a spell that deals damage, you can spend 1 sorcery point to change its damage type to radiant.",
        activities: [
          GorgetOfTheHolySoldier.cast("Light", { ability: "cha" }),
          GorgetOfTheHolySoldier.cast("Dancing Lights", { ability: "cha" }),
          GorgetOfTheHolySoldier.cast("Guiding Bolt", { slot: 1, ability: "cha" }),
          this.spendsPool(GorgetOfTheHolySoldier.cast("Guiding Bolt", {
            name: "Guiding Bolt (Sorcery Points)",
            ability: "cha",
            activation: { type: "action", value: 1, condition: "Spend 2 sorcery points; a target it hits makes the Luminous Soul save" },
          }), "feat:sorcery-points", "2"),
          itemProperty(GorgetOfTheHolySoldier.LUMINOUS_SOUL, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
            save: { ability: ["con"], calculation: "cha" },
            activationType: "special",
            condition: "When the guiding bolt cast with sorcery points hits a target: blinded until the start of your next turn",
            range: { value: "120", units: "ft" },
            data: instant,
          }),
          this.spendsPool(itemFeature("Radiant Spell", {
            activationType: "special",
            condition: "When you cast a spell that deals damage: spend 1 sorcery point to change its damage type to radiant",
            charges: "1",
          }), "feat:sorcery-points", "1"),
        ],
      },
      {
        className: "Warlock",
        property: GorgetOfTheHolySoldier.VERACIOUS_AWARENESS,
        description: "You know if you hear a lie. When you hear a creature tell one, you can force it to make a Charisma save against your spell save DC or be compelled to answer the next question you ask it truthfully, a number of times equal to your Charisma modifier per long rest.",
        activities: [
          itemProperty(GorgetOfTheHolySoldier.VERACIOUS_AWARENESS, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
            save: { ability: ["cha"], calculation: "cha" },
            activationType: "special",
            condition: "When you hear a creature tell a lie: on a failure it is compelled to answer the next question you ask it truthfully",
            range: { value: null, units: "spec" },
            uses: { max: "@abilities.cha.mod", period: "lr" },
            noeffect: true,
            data: instant,
          }),
        ],
      },
      {
        className: "Wizard",
        property: "Celestial Wards",
        description: "Your AC becomes 13 + your Dexterity or Intelligence modifier (your choice), and you have advantage on saving throws against spells and other magical effects.",
        changes: [
          helper.acFormulaAddChange("13 + @abilities.dex.mod"),
          helper.acFormulaAddChange("13 + @abilities.int.mod"),
        ],
        // no core rule: a save's roll data carries nothing about what it is against
        midiChanges: [helper.customChange("1", 20, "flags.midi-qol.magicResistance.all")],
        ac5eChanges: [helper.ac5eChange("isSpell || isMagical", 20, "flags.automated-conditions-5e.save.advantage")],
      },
    ];
  }

  /** Bracers of Defense's gate without the shield: dnd5e 6.1 knows the worn armor before effects apply. */
  get unarmoredAcBonus(): IActiveEffectChangeData {
    const change = DDBEnricherData.ChangeHelper.unsignedAddChange("2", 18, "system.attributes.ac.bonus");
    const unarmored = EffectGenerator.UNARMORED_AC_CONDITION;
    if (unarmored) change.conditions = DDBEnricherData.ChangeHelper.conditions([unarmored]);
    return change;
  }

  get litanyOfHeaven(): IDDBAdditionalActivity {
    const heal = itemProperty("Litany of Heaven", DDBEnricherData.ACTIVITY_TYPES.HEAL, {
      activationType: "special",
      condition: "Whenever you give a creature a Bardic Inspiration die",
      range: { value: "60", units: "ft" },
      noeffect: true,
      data: { duration: instantDuration() },
    });
    return {
      ...heal,
      build: {
        ...heal.build,
        generateHealing: true,
        healingPart: DDBEnricherData.basicDamagePart({ bonus: "2 * @abilities.cha.mod", types: ["healing"] }),
      },
    };
  }

  /** The cast ignores concentration ("no concentration required"). */
  ignoreConcentration(activity: IDDBAdditionalActivity): IDDBAdditionalActivity {
    const spellOverride = activity.build?.spellOverride;
    if (!spellOverride) return activity;
    return {
      ...activity,
      build: {
        ...activity.build,
        spellOverride: { ...spellOverride, properties: [...(spellOverride.properties ?? []), "concentration"] },
      },
    };
  }

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get clearAutoStatusEffect(): boolean {
    return true;
  }

  get propertyActivities(): IDDBAdditionalActivity[] {
    return this.properties.flatMap((property) => property.activities ?? []);
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity(GorgetOfTheHolySoldier.CHOOSE, DDBEnricherData.ACTIVITY_TYPES.ENCHANT, {
        noeffect: false,
        activationCondition: "When you first attune: the property for one of your character classes with 10 or more levels (any one, with a feature that ignores those requirements). Choosing the current property ends it",
        data: {
          enchant: { self: true },
          restrictions: { type: "equipment", allowMagical: true },
          // an applied effect with no expiry inherits the activity's duration; the property lasts
          duration: durationPatch({ units: "perm", value: "", special: "" }),
        },
      }),
      ...this.propertyActivities,
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const properties = this.properties;
    const profiles: IDDBEffectHint[] = properties.map((property) => ({
      name: `${GorgetOfTheHolySoldier.BASE_NAME}: ${property.className}`,
      type: "enchant",
      activityMatch: GorgetOfTheHolySoldier.CHOOSE,
      changes: [
        DDBEnricherData.ChangeHelper.overrideChange(`{} (${property.className})`, 20, "name"),
        // the gorget's only enchant activity: another profile swaps the property, this one ends it
        DDBEnricherData.ChangeHelper.overrideChange(GorgetOfTheHolySoldier.END, 20, "activities[enchant].name"),
      ],
      options: {
        durationSeconds: null,
        expiry: null,
        description: `${property.property}, the ${property.className.toLowerCase()} property (10th level).`,
      },
      data: {
        _id: GorgetOfTheHolySoldier.profileId(property.className),
        flags: {
          ddbimporter: {
            // dnd5e checks a profile's level against the wearer's character level, not a class's
            effectIdLevel: { min: 10, max: null },
            activityRiders: (property.activities ?? []).map((activity) => activity.init?.id).filter((id): id is string => !!id),
            effectRiders: [GorgetOfTheHolySoldier.propertyEffectId(property.className)],
          },
        },
      },
    }));
    const riders: IDDBEffectHint[] = properties.map((property) => ({
      // a rider of the class's profile: dnd5e suppresses it here and creates a live copy with the enchantment
      name: `${GorgetOfTheHolySoldier.BASE_NAME}: ${property.property}`,
      options: {
        transfer: true,
        durationSeconds: null,
        description: property.description,
      },
      data: { _id: GorgetOfTheHolySoldier.propertyEffectId(property.className) },
      changes: property.changes ?? [],
      tokenChanges: property.tokenChanges ?? [],
      midiChanges: property.midiChanges ?? [],
      ac5eChanges: property.ac5eChanges ?? [],
    }));
    return [
      ...profiles,
      ...riders,
      {
        name: "Luminous Soul: Blinded",
        activityMatch: GorgetOfTheHolySoldier.LUMINOUS_SOUL,
        statuses: ["Blinded"],
        options: { transfer: false, expiry: "sourceStart" },
      },
      {
        name: GorgetOfTheHolySoldier.CELESTIAL_WINGS,
        activityMatch: GorgetOfTheHolySoldier.CELESTIAL_WINGS,
        changes: [
          DDBEnricherData.ChangeHelper.upgradeChange("60", 20, "system.attributes.movement.speeds.fly"),
        ],
        options: {
          transfer: false,
          durationSeconds: null,
          description: "White-feathered wings give you a flying speed of 60 feet until you're incapacitated, you die, or you dismiss them as a bonus action.",
        },
      },
    ];
  }

  // the Invisibility, Raise Dead and Pact uses are not DDB's, so a spent one is kept across re-imports
  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true };
  }

  override async cleanup(): Promise<void> {
    // anything the parser read from the text is one of the activities above
    const keep = new Set([
      itemActivityId(GorgetOfTheHolySoldier.CHOOSE),
      ...this.propertyActivities.map((activity) => activity.init?.id).filter((id): id is string => !!id),
    ]);
    const activities = (this.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
    for (const id of Object.keys(activities)) {
      if (!keep.has(id)) delete activities[id];
    }
    for (const [name, properties] of Object.entries(GorgetOfTheHolySoldier.OWN_SPELL_IGNORED_PROPERTIES)) {
      const activity = activities[itemCastId(name)];
      if (activity?.type === "cast") foundry.utils.setProperty(activity, "spell.properties", properties);
    }
  }

}
