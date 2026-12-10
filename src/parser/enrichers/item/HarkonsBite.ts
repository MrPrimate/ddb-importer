import { CompendiumHelper, logger } from "../../../lib/_module";
import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Harkon's Bite (Van Richten's Guide to Ravenloft, and the 2024 Ravenloft: Horrors Within record):
 * +1 to ability checks and saving throws while worn, attuned or not, applied from a utility as the
 * official 2024 copy (a transfer effect would wait for attunement), and the curse's werewolf form as
 * a transform: on the night of a full moon (2024), or the werewolf lycanthropy that donning or
 * removing the necklace brings (2014). The form is the munched Werewolf of the record's ruleset when
 * the monster compendium has one, else dnd5e's own.
 */
export default class HarkonsBite extends DDBEnricherData {

  static TRANSFORM_ID = "ddbHarkonsBiteTr";

  /** dnd5e's own Werewolf per ruleset, the form when the world has not munched one. */
  static FALLBACK_FORMS: Record<string, string> = {
    "2014": "Compendium.dnd5e.monsters.Actor.7tRhrxuknTpHpYcA",
    "2024": "Compendium.dnd5e.actors24.Actor.mmWerewolf000000",
  };

  // the +1 while worn comes from the utility below, as the official copy
  override get clearAutoEffects(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const wear = itemFeature("Wear the Necklace", {
      condition: "While you wear the necklace, attuned or not; remove the effect when you take it off",
      effects: true,
    });
    // usable before attunement, which dnd5e otherwise requires of an attunement item's activities
    return [{
      ...wear,
      overrides: { ...wear.overrides, data: { ...wear.overrides?.data, visibility: { requireMagic: false } } },
    }];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Harkon's Bite",
        activityMatch: "Wear the Necklace",
        // a stable id: dnd5e matches an applied effect to its source by UUID, so a re-import's new
        // id would let the bonus be applied twice
        data: { _id: "ddbHarkonsBiteFx" },
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: null,
          description: "+1 to ability checks and saving throws while you wear the necklace.",
        },
        changes: [
          helper.unsignedAddChange("1", 20, "system.rolls.ability.check.bonus"),
          helper.unsignedAddChange("1", 20, "system.rolls.ability.save.bonus"),
        ],
      },
    ];
  }

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.TRANSFORM;
  }

  override get activity(): IDDBActivityData {
    return {
      id: HarkonsBite.TRANSFORM_ID,
      type: DDBEnricherData.ACTIVITY_TYPES.TRANSFORM,
      name: "Werewolf Curse",
      activationType: "special",
      activationCondition: this.is2014
        ? "Werewolf lycanthropy on donning or removing the necklace, again at the dawn after the next full moon while worn"
        : "While cursed, on the night of a full moon you become a Werewolf under the DM's control",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      noConsumeTargets: true,
      data: {
        duration: instantDuration(),
        // the curse reaches an unattuned wearer too (2014), and the official copy does not hide it
        visibility: { requireMagic: false },
        transform: { customize: true, mode: "", preset: "" },
        settings: {
          preset: "",
          effects: ["origin", "otherOrigin", "background", "class", "feat", "equipment", "spell"],
          keep: [],
          merge: [],
          other: [],
          spellLists: [],
          transformTokens: true,
          minimumAC: "",
          tempFormula: "",
        },
        profiles: [],
      },
    };
  }

  /** Links the munched Werewolf of the record's ruleset as the transform's form. */
  override async cleanup(): Promise<void> {
    const activities = (this.data?.system?.activities ?? {}) as Record<string, I5eActivity>;
    const transform = Object.values(activities).find((a): a is I5eTransformActivity => a.type === "transform");
    if (!transform) return;
    const rules = this.is2014 ? "2014" : "2024";
    // no configured monster compendium (e.g. the audit harness) leaves dnd5e's own Werewolf
    const pack = CompendiumHelper.getCompendiumType("monster", false);
    let uuid = HarkonsBite.FALLBACK_FORMS[rules];
    if (pack) {
      await pack.getIndex({ fields: ["name", "system.source.rules"] });
      // the legacy postfix setting names the 2014 actor "Werewolf (Legacy)"
      const entry = pack.index.find((i) => (i.name ?? "").replace(/\s*\(Legacy\)\s*$/i, "") === "Werewolf"
        && foundry.utils.getProperty(i, "system.source.rules") === rules);
      if (entry) uuid = entry.uuid;
      else logger.debug(`${this.name}: no ${rules} Werewolf in the monster compendium; linking dnd5e's`);
    }
    transform.profiles = [{
      _id: foundry.utils.randomID(),
      name: "Werewolf",
      uuid,
      cr: "",
      level: { min: null, max: null },
      sizes: [],
      types: [],
      movement: [],
    }];
  }

}
