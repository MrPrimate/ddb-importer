import GenericLairActions from "../Generic/LairActions";
import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { activityActivation, activitySave, rangePatch } from "../../data/ActivityShapes";

/**
 * Two of the lair's options ask for the same DC 15 Dexterity save: the collapsing ceiling, which
 * the parser builds as the primary, and the line of lightning between two points, which the
 * multi-save reader folds into it as a restatement. The line is built here as its own save, with
 * its damage and its 5-foot-wide line, read from the option's sentences.
 */
export default class LairActions extends GenericLairActions {

  /** The options as one plain text; a lair's parser keeps its list in `html`. */
  get #text(): string {
    const html = (this.ddbParser as { html?: string } | undefined)?.html ?? "";
    return GenericLairActions.stripBlock(html.replace(/<\/(?:li|p)>/gi, " ")).replace(/[’‘]/g, "'").replace(/\s+/g, " ").trim();
  }

  /** From "creates a 5-foot-wide line of lightning" to the end of that option's save sentence. */
  get #lineOption(): string | null {
    const match = (/[^.]*\bcreates? an? \d+-foot-wide line of lightning\b.*?\bsaving throw[^.]*\./i).exec(this.#text);
    return match?.[0] ?? null;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const option = this.#lineOption;
    const width = option?.match(/(\d+)-foot-wide line/i)?.[1];
    const length = option?.match(/(\d+) feet of each other/i)?.[1];
    const save = option?.match(/DC (\d+) (Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma) saving throw/i);
    const damage = option?.match(/(\d+) \((\d+)d(\d+)\) (\w+) damage/i);
    if (!option || !width || !length || !save || !damage) return super.additionalActivities;
    return [
      ...super.additionalActivities,
      {
        init: { name: "Lightning Line", id: "ddbLightningLine", type: LairActions.ACTIVITY_TYPES.SAVE },
        build: {
          generateSave: true,
          generateDamage: true,
          generateActivation: true,
          generateConsumption: false,
          generateTarget: true,
          generateRange: true,
          includeBaseDamage: false,
          saveOverride: activitySave({ ability: [save[2].slice(0, 3).toLowerCase()], dc: save[1] }),
          damageParts: [LairActions.basicDamagePart({
            number: Number(damage[2]), denomination: Number(damage[3]), types: [damage[4].toLowerCase()], scalingMode: "none",
          })],
          onSave: "none",
          activationOverride: activityActivation({ type: "lair" }),
          targetOverride: foundry.utils.mergeObject(
            _MonsterFeatureSupport.targetWith({ type: "creature" }, { type: "line", size: length }),
            { template: { width } },
          ),
          rangeOverride: rangePatch({ units: "ft", value: length, special: "" }),
        },
        overrides: { noConsumeTargets: true, noeffect: true },
      },
    ];
  }

}
