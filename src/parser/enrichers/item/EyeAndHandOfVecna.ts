import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemCastSpellName, itemFeature, setItemCastCharges, setItemCastDetails } from "./_ItemActivities";

/**
 * The Eye and Hand of Vecna together. The parser's single save merged the hand's Icy Touch dice
 * (2d8 cold) with the paired artifacts' own attack. Icy Touch is now a melee damage rule (any melee
 * spell attack with the hand or melee weapon attack with a weapon it holds), and the save is the
 * pair's property, free: 2024 Necrotic Reduction (DC 18 Con, 7d6 necrotic, half on a success), 2014
 * a melee touch that drops the target to 0 Hit Points on a failed DC 18 Con save. The 2024 record's
 * "attuned to both" benefits (poison and Poisoned immunity, Initiative advantage) are dropped by the
 * parser's restriction filter, but this record is both artifacts, so they always apply. The 2014
 * record's DDB modifiers carry neither the eye's truesight nor the hand's Strength 20, so those are
 * added. The eye's X-ray Vision and the pair's Regeneration (1d10 at the start of each turn with at
 * least 1 Hit Point) are their own activities.
 * Both artifacts' spells cost their printed charges at DC 18, which DDB's 2024 item spells leave
 * free, and Wish is a use of its own that only comes back after 30 days.
 */
export default class EyeAndHandOfVecna extends DDBEnricherData {

  static EYE_SPELLS: [string, number][] = [
    ["Clairvoyance", 2],
    ["Crown of Madness", 1],
    ["Disintegrate", 4],
    ["Dominate Monster", 5],
    ["Eyebite", 4],
  ];

  static HAND_SPELLS: [string, number][] = [
    ["Finger of Death", 5],
    ["Sleep", 1],
    ["Slow", 2],
    ["Teleport", 3],
  ];

  /**
   * The artifact's casts at their printed charges and DC 18, and Wish once, with no recovery dnd5e can
   * track: "can't be used again until 30 days have passed". Shared with the Eye alone, which names the
   * attunement Wish needs (`wishCondition`).
   */
  static setVecnaCasts(
    data: { system?: { activities?: Record<string, I5eActivity> } },
    spells: [string, number][],
    wishCondition = "Once used, not again until 30 days have passed",
  ): void {
    setItemCastCharges(data, spells.map(([spell, charges]) => ({ spell, charges, dc: 18 })));
    for (const activity of Object.values(data.system?.activities ?? {})) {
      if (activity.type !== "cast" || itemCastSpellName(activity) !== "Wish") continue;
      activity.uses = { spent: 0, max: "1", recovery: [] };
      foundry.utils.setProperty(activity, "consumption.targets", [
        { type: "activityUses", target: "", value: "1", scaling: { mode: "", formula: "" } },
      ]);
    }
    setItemCastDetails(data, { Wish: { activation: { type: "action", value: 1, condition: wishCondition } } });
  }

  /**
   * The pair's touch power, free: 2024 Necrotic Reduction, 2014 a melee touch that drops a creature
   * with a skeleton to 0 Hit Points. `condition` prefixes the trigger (the Eye alone needs both
   * artifacts attuned).
   */
  static pairTouchActivity(is2014: boolean, condition = ""): IDDBActivityData {
    const prefix = condition ? `${condition}. ` : "";
    if (is2014) {
      return {
        name: "Deadly Touch",
        activationType: "action",
        activationCondition: `${prefix}Hit a creature with a skeleton you can reach with a melee attack (weapon or spell attack bonus)`,
        noConsumeTargets: true,
        targetType: "creature",
        targetCount: "1",
        data: {
          range: { override: true, units: "touch" },
          save: { ability: ["con"], dc: { calculation: "", formula: "18" } },
          damage: { onSave: "none", parts: [] },
          duration: { value: "", units: "inst", special: "", override: true },
        },
      };
    }
    return {
      name: "Necrotic Reduction",
      activationType: "action",
      activationCondition: condition,
      noConsumeTargets: true,
      targetType: "creature",
      targetCount: "1",
      data: {
        range: { override: true, value: "5", units: "ft" },
        save: { ability: ["con"], dc: { calculation: "", formula: "18" } },
        damage: {
          onSave: "half",
          parts: [DDBEnricherData.basicDamagePart({ number: 7, denomination: 6, types: ["necrotic"] })],
        },
        duration: { value: "", units: "inst", special: "", override: true },
      },
    };
  }

  /**
   * The eye's X-ray Vision out to 30 feet: 2024 a Magic action for 1 minute; 2014 an action, as a
   * ring of X-ray vision, until ended as a Bonus Action. With both artifacts attuned it never causes
   * exhaustion (`paired`).
   */
  static xRayVision(is2014: boolean, paired: boolean): IDDBAdditionalActivity {
    if (!is2014) {
      return itemFeature("X-ray Vision", {
        activationType: "action",
        condition: "Solid objects within 30 feet appear transparent; it sees through 1 foot of stone, 1 inch of common metal or 3 feet of wood or dirt, but not lead",
        range: { value: "30", units: "ft" },
        duration: { value: "1", units: "minute" },
      });
    }
    const exhaustion = paired
      ? "never causes exhaustion while attuned to both the Eye and the Hand"
      : "using it more than once before a Long Rest calls for the ring's DC 15 Constitution save against exhaustion";
    return itemFeature("X-ray Vision", {
      activationType: "action",
      condition: `See as if wearing a ring of X-ray vision (30 feet); ${exhaustion}`,
      range: { value: "30", units: "ft" },
      duration: { value: "", units: "spec", special: "Until you end it as a Bonus Action" },
    });
  }

  /**
   * Regeneration: 1d10 Hit Points at the start of each turn you start with at least 1 Hit Point. A
   * single artifact regenerates only while paired with the other, so with a `condition` it is a
   * special activation with the timing in its condition rather than a turn start one.
   */
  static regeneration(condition = ""): IDDBAdditionalActivity {
    return itemActivity("Regeneration", DDBEnricherData.ACTIVITY_TYPES.HEAL, {
      activationType: condition ? "special" : "turnStart",
      activationCondition: condition
        ? `${condition}: at the start of your turn, if you have at least 1 Hit Point`
        : "You start your turn with at least 1 Hit Point",
      data: {
        healing: DDBEnricherData.basicDamagePart({ number: 1, denomination: 10, type: "healing" }),
        duration: { value: "", units: "inst", special: "", override: true },
      },
    });
  }

  /** The 2014 eye's truesight, which the 2014 printing gives no range: 120 feet, as True Seeing. */
  static truesight2014Change(): IActiveEffectChangeData {
    return DDBEnricherData.ChangeHelper.upgradeChange("120", 20, "system.attributes.senses.ranges.truesight");
  }

  /**
   * The passives of being attuned to both artifacts: 2024 Danger Sense and Poison Immunity
   * (Initiative Advantage, Poison damage and Poisoned immunity), 2014 immunity to poison and disease
   * (the changes DDB's modifiers give the combined 2014 record) and no surprise, which dnd5e has no
   * trait for. `disabled` leaves it switched off for a single artifact, whose bearer switches it on
   * while attuned to the other.
   */
  static togetherEffect(is2014: boolean, disabled = false): IDDBEffectHint {
    const helper = DDBEnricherData.ChangeHelper;
    const benefits = is2014
      ? "You are immune to disease and poison, and unless you are incapacitated you can't be surprised."
      : "You have Advantage on Initiative rolls, and Immunity to Poison damage and the Poisoned condition.";
    return {
      name: "Eye and Hand Together",
      options: {
        transfer: true,
        disabled,
        durationSeconds: null,
        expiry: null,
        description: disabled
          ? `While attuned to both the Eye and the Hand of Vecna (switch this on when you are): ${benefits}`
          : benefits,
      },
      changes: is2014
        ? [
          helper.damageImmunityChange("poison"),
          helper.conditionImmunityChange("diseased"),
        ]
        : [
          helper.damageImmunityChange("poison"),
          helper.conditionImmunityChange("poisoned"),
          helper.overrideChange("1", 20, "flags.dnd5e.initiativeAdv"),
        ],
    };
  }

  /** The hand's Icy Touch: 2d8 extra Cold damage on melee attacks with the hand or a weapon it holds. */
  static icyTouchEffect(): IDDBEffectHint {
    return {
      name: "Icy Touch",
      // passive: keep the item text's durations off it
      options: {
        transfer: true,
        durationSeconds: null,
        expiry: null,
        description: "Melee spell attacks with the hand and melee attacks with a weapon it holds deal an extra 2d8 Cold damage on a hit.",
      },
      changes: [
        DDBEnricherData.ChangeHelper.ruleBonusChange("damage", "2d8[cold]", {
          conditions: DDBEnricherData.ChangeHelper.MELEE_ATTACK_FILTER,
        }),
      ],
    };
  }

  // the casts' own uses are not DDB's, so a spent one is kept across re-imports
  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true };
  }

  override async cleanup(): Promise<void> {
    EyeAndHandOfVecna.setVecnaCasts(this.data, [...EyeAndHandOfVecna.EYE_SPELLS, ...EyeAndHandOfVecna.HAND_SPELLS]);
  }

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return EyeAndHandOfVecna.pairTouchActivity(Boolean(this.is2014));
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      EyeAndHandOfVecna.xRayVision(Boolean(this.is2014), true),
      EyeAndHandOfVecna.regeneration(),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const effects: IDDBEffectHint[] = [EyeAndHandOfVecna.icyTouchEffect()];
    if (this.is2014) {
      effects.push({
        name: "Truesight and Great Strength",
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "The eye's truesight (the 2014 printing gives no range; 120 feet is assumed) and the hand's Strength of 20.",
        },
        changes: [
          EyeAndHandOfVecna.truesight2014Change(),
          DDBEnricherData.ChangeHelper.upgradeChange("20", 20, "system.abilities.str.value"),
        ],
      });
    } else {
      effects.push(EyeAndHandOfVecna.togetherEffect(false));
    }
    return effects;
  }

}
