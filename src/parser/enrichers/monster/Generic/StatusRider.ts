import { ACTOR } from "../../../../config/dictionary/actor/actor";
import DDBDescriptions from "../../../lib/DDBDescriptions";
import DDBEnricherData from "../../data/DDBEnricherData";
import _MonsterFeatureSupport from "./_MonsterFeatureSupport";
import { rangePatch, specialActivation, targetPatch, templatePatch } from "../../data/ActivityShapes";

interface IStatusRider {
  name: string;
  statuses?: string[];
  changes?: IActiveEffectChangeData[];
  /** Changes whose values the stat block prints ("rolls 1d6", "rolls 1d8"), read from its text. */
  textChanges?: (text: string) => IActiveEffectChangeData[];
  /**
   * How long a rider with no turn edge of its own lasts. A rider lasting a minute or less ends on
   * the turn edge its text names ("until the start of the pixie's next turn"), where it names one.
   */
  durationSeconds?: number | null;
  /** A turn-edge end, such as the start of the monster's next turn (`sourceStart`). */
  expiry?: T5eEffectExpiry;
  description?: string;
  /**
   * The wording the feature must carry for the rider to apply, for a name that unrelated monsters
   * share: a Roper's "Tendril" grapples, a Gas Spore's poisons.
   */
  requires?: RegExp;
  /** A 2024 stat block's rider; a 2014 feature of the same name works differently. */
  only2024?: boolean;
  /**
   * The monster takes the rider itself, not the feature's target (the intellect devourer's Total
   * Cover inside its host), so a self utility beside the parser's activity carries it.
   */
  self?: boolean;
  /**
   * An activation condition: for the self utility of a `self` rider, or else for the parser's
   * activity (the trigger of a trait's save, or the save another feature rolls).
   */
  condition?: string;
  /**
   * The parser's activity reaches every creature within this many feet of the monster, with a note
   * of who may be affected (the ash zombie's puff, which the parser reads as one creature at 5 feet).
   */
  emanation?: { feet: string; who: string };
}

/**
 * Condition and modifier riders on monster features whose stat-block text the feature parser
 * does not turn into an effect (it catches "the target has the X condition" phrasings, not
 * "is Frightened until..." or speed and AC adjustments). The table matches Monster Manual effects
 * by feature name. A name shared by unrelated features is only matched with the wording it
 * requires (`requires`), and generic names with no such tell (Gore, Claws, Rally, Protection)
 * are absent. Registered through DDBMonsterFeatureEnricher.GENERIC_FEATURE_NAME as "Status Rider".
 */
export default class StatusRider extends _MonsterFeatureSupport {

  /**
   * "the target starts burning", "has the Burning condition". "is Burning (2d4 Acid)" and "has the
   * Burning condition (2d4 Acid)" burn for other damage than the condition's 1d4 Fire, which the
   * status's automation would roll, so those wordings get a described rider without the status.
   */
  static burning(): IStatusRider[] {
    return [
      // a text that names other damage anywhere ("has the Burning condition (4d4 Acid) ... the Burning
      // condition cannot be removed", "taking 6 (1d12) Fire damage ... instead of the normal burning
      // damage") takes only the described rider
      {
        name: "Burning",
        statuses: ["Burning"],
        requires: /^(?![\s\S]*\b(?:(?:is Burning|Burning condition) \(\d|instead of the (?:normal|usual) burning damage))[\s\S]*(?:starts burning|\bBurning condition\b|\bis Burning\b)/i,
      },
      {
        name: "Burning",
        durationSeconds: null,
        description: "Burning, but taking the damage the feature names at the start of each turn in place of 1d4 Fire. It ends as the Burning condition does.",
        // "(2d4 Acid)", "(1d8)", "(4d6, same damage type)"
        requires: /\b(?:is Burning|Burning condition) \(\d+d\d+[^)]*\)|\binstead of the (?:normal|usual) burning damage\b/i,
      },
    ];
  }

  static riders(): Record<string, IStatusRider[]> {
    const C = DDBEnricherData.ChangeHelper;
    const chaos = (): IStatusRider[] => [
      { name: "Chaos: 1 Charmed", statuses: ["Charmed"], durationSeconds: 60, description: "Roll a d4: on a 1 the target is Charmed." },
      { name: "Chaos: 2 Frightened", statuses: ["Frightened"], durationSeconds: 60, description: "Roll a d4: on a 2 the target is Frightened." },
      { name: "Chaos: 3 Poisoned", statuses: ["Poisoned"], durationSeconds: 60, description: "Roll a d4: on a 3 the target is Poisoned." },
      { name: "Chaos: 4 Incapacitated", statuses: ["Incapacitated"], durationSeconds: 60, description: "Roll a d4: on a 4 the target is Incapacitated." },
    ];
    const burning = StatusRider.burning;
    return {
      "Baleful Command": [{ name: "Frightened and Incapacitated", statuses: ["Frightened", "Incapacitated"] }],
      "Brutal Gore": [{ name: "Prone", statuses: ["Prone"] }],
      // "Failure: ... the target starts burning", "and is Burning (2d4 Acid)" (Drakkenheim)
      "Acid Spray": burning(),
      "Burn": burning(),
      "Chaos Blade": chaos(),
      "Chaos Claw": chaos(),
      "Chaos Staff": chaos(),
      "Charming": [{
        name: "Charmed and Incapacitated",
        statuses: ["Charmed", "Incapacitated"],
        durationSeconds: 60,
        requires: /Charmed condition[\s\S]{0,120}Incapacitated condition/i,
      }],
      "Corrupting Touch": [{
        name: "Slimed",
        statuses: ["Poisoned"],
        durationSeconds: null,
        description: "Poisoned until the slime is scraped off with an action. Any creature other than an Ooze is Poisoned while within 10 feet of the slimed target.",
        requires: /\bslimed\b/i,
      }],
      "Curse of the Riddle": [{ name: "Cursed", statuses: ["Cursed"], durationSeconds: null }],
      "Cursed Touch": [{ name: "Cursed", statuses: ["Cursed"], durationSeconds: null }],
      "Euphoria Breath": [{ name: "Incapacitated", statuses: ["Incapacitated"], durationSeconds: 60 }],
      "Faerie Dust": [
        { name: "Charmed", statuses: ["Charmed"], durationSeconds: 60 },
        { name: "Poisoned", statuses: ["Poisoned"], durationSeconds: 60 },
      ],
      "Fiendish Blood": [{ name: "Cursed", statuses: ["Cursed"], changes: [C.movementBonusChange("-10")], durationSeconds: null, only2024: true }],
      "First Roar": [{ name: "Frightened", statuses: ["Frightened"], durationSeconds: 60 }],
      // "deafened and frightened for 1 minute. A frightened creature is paralyzed and can repeat the
      // saving throw, ending the effect on itself on a success": one effect, as the dnd5e SRD has it
      "Second Roar": [{ name: "Deafened, Frightened and Paralyzed", statuses: ["Deafened", "Frightened", "Paralyzed"], durationSeconds: 60 }],
      "Third Roar": [{ name: "Prone", statuses: ["Prone"] }],
      "Freezing Burst": [{ name: "Speed 0", changes: [C.movementMultiplierChange("0")], durationSeconds: 6, only2024: true }],
      // the die grows with the dragon: 1d6 for the adult, 1d8 for the ancient
      "Giggling Magic": [{
        name: "Giggling",
        textChanges: (text) => {
          const die = `-${(/\brolls (\d+d\d+) whenever\b/i).exec(text)?.[1] ?? "1d6"}`;
          return [
            C.unsignedAddChange(die, 20, "system.rolls.ability.check.bonus"),
            C.unsignedAddChange(die, 20, "system.rolls.attack.msak.bonus"),
            C.unsignedAddChange(die, 20, "system.rolls.attack.mwak.bonus"),
            C.unsignedAddChange(die, 20, "system.rolls.attack.rsak.bonus"),
            C.unsignedAddChange(die, 20, "system.rolls.attack.rwak.bonus"),
          ];
        },
        durationSeconds: 60,
      }],
      // 2024 speed penalties; the 2014 Ice Spear is a save with its own duration, left to the parser
      "Great Bow": [{ name: "Speed -10 ft", changes: [C.movementBonusChange("-10")], durationSeconds: 6, only2024: true }],
      "Ice Spear": [{ name: "Speed -10 ft", changes: [C.movementBonusChange("-10")], durationSeconds: 6, only2024: true }],
      "Icy Bite": [{ name: "Speed -5 ft", changes: [C.movementBonusChange("-5")], durationSeconds: 6, only2024: true }],
      "Ocean Spear": [{ name: "Speed -10 ft", changes: [C.movementBonusChange("-10")], durationSeconds: 6, only2024: true }],
      "Inferno Blast": [{ name: "Exhaustion", statuses: ["Exhaustion:1"], durationSeconds: null }],
      "Invitation": [{ name: "Total Cover", statuses: ["coverTotal"], requires: /Total Cover/i }],
      "Majestic Song": [
        { name: "Charmed", statuses: ["Charmed"], durationSeconds: 6 },
        { name: "Frightened", statuses: ["Frightened"], durationSeconds: 6 },
      ],
      "Misty Escape": [{ name: "Paralyzed", statuses: ["Paralyzed"], durationSeconds: null, description: "Paralyzed in the resting place until it regains at least 1 hit point." }],
      "Mucus Cloud": [{ name: "Cursed", statuses: ["Cursed"], durationSeconds: null }],
      "Noxious Miasma": [{ name: "AC -2", changes: [C.unsignedAddChange("-2", 20, "system.attributes.ac.bonus")], durationSeconds: 6 }],
      "Ooze Cube": [{ name: "Total Cover", statuses: ["coverTotal"], durationSeconds: null }],
      "Psychic Warp": [
        { name: "Charmed", statuses: ["Charmed"], durationSeconds: 60 },
        { name: "Prone", statuses: ["Prone"] },
      ],
      "Rapport Spores": [{ name: "Telepathy 30 ft", changes: [C.upgradeChange("30", 20, "system.traits.languages.communication.telepathy.value")], durationSeconds: 3600 }],
      "Ravage": [{ name: "Prone", statuses: ["Prone"], requires: /Prone condition/i }],
      "Repulsion Breath": [{ name: "Prone", statuses: ["Prone"] }],
      "Restless Touch": [{ name: "Cursed", statuses: ["Cursed"], durationSeconds: 86400 }],
      "Rotting Fist": [{ name: "Cursed", statuses: ["Cursed"], durationSeconds: null }],
      "Scorching Sands": [{ name: "Half Speed", changes: [C.movementMultiplierChange("0.5")], durationSeconds: 6, only2024: true }],
      "Shadowy Teleport": [{ name: "Invisible", statuses: ["Invisible"], durationSeconds: 60 }],
      "Shimmering Shield": [{ name: "Shielded", changes: [C.unsignedAddChange("2", 20, "system.attributes.ac.bonus")], durationSeconds: 6 }],
      "Spiteful Escape": [{ name: "Cursed", statuses: ["Cursed"], durationSeconds: null, description: "Disadvantage on ability checks and saving throws until the curse ends." }],
      "Stake to the Heart": [{ name: "Paralyzed", statuses: ["Paralyzed"], durationSeconds: null }],
      "Steam Breath": burning(),
      "Steal Body": [{ name: "Total Cover", statuses: ["coverTotal"], durationSeconds: null, self: true, condition: "While inside its host" }],
      // the 2014 intellect devourer's Steal Body
      "Body Thief": [{ name: "Total Cover", statuses: ["coverTotal"], durationSeconds: null, self: true, condition: "While inside its host" }],
      // per-ability save keys: the actor-level save mode is lost on actors without stored roll data
      "Vile Curse": [{
        name: "Cursed",
        statuses: ["Cursed"],
        // death saves are rolled apart from ability saves
        changes: [
          C.disadvantageAttackChange(),
          ...ACTOR.abilities.map((ability) => C.disadvantageAbilitySaveChange(ability.value)),
          C.disadvantageDeathSaveChange(),
        ],
        durationSeconds: null,
        description: "Disadvantage on attack rolls and saving throws until the curse ends. The target repeats the save at the end of each of its turns.",
        requires: /\bdisadvantage on attack rolls and saving throws\b/i,
      }],
      "Ash Puff": [{
        name: "Disadvantage",
        changes: [
          C.disadvantageAttackChange(),
          ...ACTOR.abilities.flatMap((ability) => [
            C.disadvantageAbilitySaveChange(ability.value),
            C.disadvantageAbilityCheckChange(ability.value),
          ]),
          C.disadvantageDeathSaveChange(),
        ],
        durationSeconds: 60,
        description: "Disadvantage on attack rolls, saving throws, and ability checks for 1 minute. The creature repeats the save at the end of each of its turns, ending the effect on a success.",
        requires: /\bdisadvantage on attack rolls, saving throws, and ability checks\b/i,
        condition: "The first time the zombie takes damage",
        emanation: { feet: "5", who: "Living creatures" },
      }],
      "Poison Spores": [{
        name: "Poisoned",
        statuses: ["Poisoned"],
        durationSeconds: 60,
        description: "Poisoned for 1 minute. The creature repeats the save at the end of each of its turns, ending the effect on a success.",
        requires: /\bwithin 5 feet of the \w+ when this happens must succeed\b[^.]*\bpoisoned for 1 minute\b/i,
        condition: "Whenever it takes damage",
        emanation: { feet: "5", who: "Each creature within 5 feet" },
      }],
      // the ray of frost is not on the shiver's spell list, so the utility only carries the rider
      "Eye of Frost": [{
        name: "Restrained",
        statuses: ["Restrained"],
        durationSeconds: null,
        description: "Restrained until it uses an action to succeed on the Strength check.",
        requires: /\bthe target is also restrained\b/i,
        condition: "If the ray of frost hits",
      }],
      // Demogorgon's 2014 Gaze outcomes, which the parser splits into their own features
      "1 Beguiling Gaze": [{
        name: "Stunned",
        statuses: ["Stunned"],
        expiry: "sourceStart",
        description: "Stunned until the start of Demogorgon's next turn or until he is no longer within line of sight.",
        requires: /\bThe target is stunned until the start of\b/i,
        condition: "A target that failed the Gaze save",
      }],
      "2 Hypnotic Gaze": [{
        name: "Charmed",
        statuses: ["Charmed"],
        expiry: "sourceStart",
        description: "Charmed by Demogorgon until the start of his next turn; he chooses how it uses its actions, reactions, and movement.",
        requires: /\bThe target is charmed by [^.]+? until the start of\b/i,
        condition: "A target that failed the Gaze save",
      }],
      "Curse of the Evil Eye": [{
        name: "Cursed",
        statuses: ["Cursed"],
        changes: [
          C.movementMultiplierChange("0.5"),
          ...["str", "dex"].flatMap((ability) => [
            C.disadvantageAbilityCheckChange(ability),
            C.disadvantageAbilitySaveChange(ability),
            C.disadvantageAbilityAttackChange(ability),
          ]),
        ],
        durationSeconds: null,
        description: "Speed halved, and Disadvantage on Strength and Dexterity ability checks, saving throws and attacks. The creature repeats the save whenever it finishes a Long Rest.",
        condition: "Used with Evil Eye: the use is spent on either result, and the curse applies only on a failed save",
        requires: /\bspeed halved\b[^.]*\bdisadvantage on ability checks, saving throws, and attacks based on Strength or Dexterity\b/i,
      }],
      "Crackling Wave": [{ name: "Cursed", statuses: ["Cursed"], durationSeconds: 6 }],
      "Injecting Claw": [{ name: "Cursed", statuses: ["Cursed"], durationSeconds: null }],
      "Mutating Claw": [{ name: "Cursed", statuses: ["Cursed"], durationSeconds: null }],
      "Silver Needle": [
        { name: "Cursed", statuses: ["Cursed", "Poisoned"], changes: [C.movementBonusChange("-10")], durationSeconds: 60, only2024: true },
        // the 2014 curse slows and saps rather than poisons
        {
          name: "Cursed",
          statuses: ["Cursed"],
          changes: [C.movementBonusChange("-10")],
          durationSeconds: 60,
          description: "Speed reduced by 10 feet; subtract 1d4 from each ability check and attack roll.",
          requires: /subtract the number rolled/i,
        },
      ],
      "Stench Spray": [{ name: "Poisoned", statuses: ["Poisoned"], durationSeconds: 60 }],
      "Tendril": [{ name: "Poisoned", statuses: ["Poisoned"], durationSeconds: 60, requires: /Poisoned condition/i }],
      "Tentacle Slam": [{ name: "Stunned", statuses: ["Stunned"], durationSeconds: 6 }],
      "Thunderbolt": [{ name: "Blinded and Deafened", statuses: ["Blinded", "Deafened"], durationSeconds: 6, requires: /Blinded and Deafened conditions/i }],
      "Thunderous Bellow": [{ name: "Deafened and Frightened", statuses: ["Deafened", "Frightened"], durationSeconds: 60 }],
      // the Human Brawler's "must succeed on a DC 13 Dexterity saving throw or take the same amount of
      // damage and fall prone"; Adam's and Kishina's Prone is read by the parser
      "Throw": [{ name: "Prone", statuses: ["Prone"], requires: /\bsaving throw or take the same amount of damage and fall prone\b/i }],
      "Unnerving Gaze": [{ name: "Frightened", statuses: ["Frightened"], durationSeconds: 6 }],
      "Warping Hex": [{ name: "Exhaustion", statuses: ["Exhaustion:1"], durationSeconds: null }],
      "Water Jet": [{ name: "Prone", statuses: ["Prone"], requires: /\bprone\b/i }],
      "Web Strand": [{ name: "Restrained", statuses: ["Restrained"], durationSeconds: null }],
      "Weight of Years": [{ name: "Exhaustion", statuses: ["Exhaustion:1"], durationSeconds: null }],
      "Whirlwind": [{ name: "Prone", statuses: ["Prone"], requires: /\bprone\b/i }],
      "World-Shaking Movement": [{ name: "Prone", statuses: ["Prone"] }],
    };
  }

  /** Feature names are keyed without any parenthetical suffix ("Charming (Recharge 5-6)"). */
  get riderKey(): string {
    return (this.name ?? "").split("(")[0].trim();
  }

  /** How a status reads in stat-block text, where its id does not ("Hiding" is "hide", "coverTotal" is "total cover"). */
  static #STATUS_WORDS: Record<string, RegExp> = {
    hiding: /\bhid(?:e|den|ing)\b|\binvisible\b/i,
    covertotal: /\btotal cover\b/i,
    cursed: /\bcurse/i,
    exhaustion: /\bexhaustion\b/i,
  };

  /**
   * Whether the text names every status a rider imposes. A name shared across printings or books
   * often means something else: the 2014 Bronze Dragon's Repulsion Breath pushes without knocking
   * prone.
   */
  #namesStatuses(rider: IStatusRider): boolean {
    return (rider.statuses ?? []).every((status) => {
      const word = status.split(":")[0].toLowerCase();
      return (StatusRider.#STATUS_WORDS[word] ?? new RegExp(`\\b${word}`, "i")).test(this.text);
    });
  }

  /** The table entry for this feature, before the ruleset and wording are checked. */
  get riderEntry(): IStatusRider[] {
    return StatusRider.riders()[this.riderKey] ?? [];
  }

  /** The riders this feature carries: its name's entry, kept to this ruleset and wording. */
  get riders(): IStatusRider[] {
    return this.riderEntry.filter((rider) =>
      (!rider.only2024 || !this.is2014) && (!rider.requires || rider.requires.test(this.text))
      && this.#namesStatuses(rider));
  }

  /**
   * Traits whose rider follows from an event, with no activity of their own to carry it: the
   * vampire's Paralyzed once back in its resting place, the arch-hag's parting curse.
   */
  static #TRIGGERED = new Set(["Misty Escape", "Spiteful Escape"]);

  get #needsActivity(): boolean {
    // a version with its own activation (an Elf Vampire's reaction) keeps the parser's activity
    const activation = this.parser.actionData?.activation?.type ?? "";
    return StatusRider.#TRIGGERED.has(this.riderKey) && this.riders.length > 0 && ["", "special"].includes(activation);
  }

  override get type(): IDDBActivityType | null {
    return this.#needsActivity ? DDBEnricherData.ACTIVITY_TYPES.UTILITY : null;
  }

  static SELF_ID = "ddbStatusRidSelf";

  /** The name of the self utility a `self` rider rides on. */
  selfName(rider: IStatusRider): string {
    return `${this.riderKey}: ${rider.name}`;
  }

  /**
   * Riders of which the target takes one, picked by the monster ("the Charmed or Frightened
   * condition (performer's choice)") or rolled (the slaad's d4): midi-qol, which applies every effect
   * an activity links, asks for the one instead.
   */
  static #ALTERNATIVES = new Set(["Chaos Blade", "Chaos Claw", "Chaos Staff", "Faerie Dust", "Majestic Song", "Psychic Warp"]);

  override get activity(): IDDBActivityData | null {
    if (!this.#needsActivity) {
      // the table entry is checked first: reading `riders` can ask the parser for its save
      // sections, which reads this activity hint back (BurningRider)
      const shapesActivity = (rider: IStatusRider) => !rider.self && (!!rider.condition || !!rider.emanation);
      const alternatives = StatusRider.#ALTERNATIVES.has(this.riderKey);
      if (!alternatives && !this.riderEntry.some(shapesActivity)) return null;
      const riders = this.riders;
      const chooses = alternatives && riders.length > 1;
      const rider = riders.find(shapesActivity);
      if (!rider && !chooses) return null;
      const data = {
        ...(rider?.emanation ? this.emanation(rider.emanation) : {}),
        ...(chooses ? { midiProperties: { chooseEffects: true } } : {}),
      };
      return {
        ...(rider?.condition ? { activationCondition: rider.condition } : {}),
        ...(Object.keys(data).length > 0 ? { data } : {}),
        primaryOnly: true,
      };
    }
    return {
      type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
      activationType: "special",
      noConsumeTargets: true,
      ...(this.riderKey === "Misty Escape" ? { targetSelf: true } : {}),
    };
  }

  /** A radius around the monster reaching every creature in it, with who may be affected as the target note. */
  emanation({ feet, who }: { feet: string; who: string }): { target: I5eActivityTarget; range: I5eActivityRange } {
    const target = _MonsterFeatureSupport.targetWith({ type: "creature", count: "" }, { type: "radius", size: feet });
    if (target.affects) target.affects.special = who;
    return { target, range: rangePatch({ units: "self", value: null }) };
  }

  override get additionalActivities(): Partial<IDDBAdditionalActivity>[] | null {
    if (!this.riderEntry.some((entry) => entry.self)) return [];
    const rider = this.riders.find((entry) => entry.self);
    if (!rider) return [];
    const activity = this.extra(this.selfName(rider), StatusRider.SELF_ID, "utility", {
      targetOverride: targetPatch({ type: "self", count: "1", template: templatePatch({ type: "" }) }),
      rangeOverride: rangePatch({ units: "self" }),
      activationOverride: specialActivation(rider.condition ?? ""),
    });
    // extra() keeps secondary rolls effect-free; this activity exists to carry the rider
    activity.overrides = { ...activity.overrides, noeffect: false };
    return [activity];
  }

  /**
   * The parser's own "Status: X" effect duplicates a rider on some monsters; the table replaces
   * it. A feature the table does not apply to keeps what the parser made.
   */
  override get clearAutoEffects(): boolean {
    return this.riders.length > 0;
  }

  /**
   * The turn edge a rider ends on: its own, else for a rider lasting a minute or less the one its
   * text names. A rider with no duration (Prone) has no edge, even beside a timed one.
   */
  #expiry(rider: IStatusRider): T5eEffectExpiry | null {
    if (rider.expiry) return rider.expiry;
    if (!rider.durationSeconds || rider.durationSeconds > 60) return null;
    return DDBDescriptions.nextTurnExpiry(this.text)?.expiry ?? null;
  }

  override get effects(): IDDBEffectHint[] {
    // an attack with a save beside it ("Hit: ... Constitution Saving Throw: DC 15. Failure: The
    // target is cursed") imposes the rider on the failed save, never on the hit
    const onSave = !!(this.parser.isAttack && this.parser.isSave);
    return this.riders.map((rider) => {
      const expiry = this.#expiry(rider);
      return {
        name: `${this.riderKey}: ${rider.name}`,
        ...(rider.self
          ? { activityMatch: this.selfName(rider) }
          : onSave ? { activityTypesMatch: [DDBEnricherData.ACTIVITY_TYPES.SAVE] } : {}),
        statuses: rider.statuses,
        changes: rider.textChanges ? rider.textChanges(this.text) : rider.changes,
        options: {
          ...(rider.durationSeconds !== undefined ? { durationSeconds: rider.durationSeconds } : {}),
          ...(expiry ? { expiry } : {}),
          ...(rider.description ? { description: rider.description } : {}),
        },
      };
    });
  }

}
