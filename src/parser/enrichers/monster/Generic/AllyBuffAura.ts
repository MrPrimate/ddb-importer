import DDBEnricherData from "../../data/DDBEnricherData";
import DDBDescriptions from "../../../lib/DDBDescriptions";
import SRDEffects from "../../effects/SRDEffects";

/**
 * Ally-buff emanations: "the hobgoblin and its allies have Advantage on attack
 * rolls and saving throws" (Aura of Authority, Marshal Undead 2024) and
 * "creatures of the knight's choice ... have Immunity to the Charmed and
 * Frightened conditions" (Aura of Bravery). "Aura" places the emanation from
 * the monster's token and a native applyActiveEffect behavior carries the buff
 * to allies inside it. Wordings the rules layer cannot express - "advantage on
 * saving throws against effects that turn Undead" (Marshal Undead 2014, Turning
 * Defiance) - emit nothing, as does "while not Incapacitated": nothing native
 * gates a region on its owner's condition. "Allies in a 10-foot Emanation ... have Advantage on
 * saving throws to avoid or end the Charmed or Frightened condition" (Words of Reason) carries an
 * AC5e-only save Advantage against those conditions.
 */
export default class AllyBuffAura extends DDBEnricherData {

  /** The monster feature parser's raw trait text; the document description is not built yet. */
  get traitText(): string {
    const parser = this.ddbParser as { strippedHtml?: string; html?: string } | undefined;
    return parser?.strippedHtml
      ?? parser?.html
      ?? ((this.document?.system?.description?.value ?? "") as string);
  }

  get isAdvantageAura(): boolean {
    return (/advantage on attack rolls and saving throws/i).test(this.traitText);
  }

  get isConditionImmunityAura(): boolean {
    // the Valkyrie (D&D Beyond Drops) prints "condition", singular
    return (/immunity to the charmed and frightened conditions?/i).test(this.traitText);
  }

  /**
   * The conditions an ally emanation gives save Advantage against. AC5e reads the conditions the
   * triggering activity applies for the initial save; a save to end one is an opt-in, since nothing
   * in an end-of-turn save names the condition it ends.
   */
  get conditionSaveStatuses(): string[] {
    if (!(/\ballies in an? \d+-foot Emanation\b[^.]*\bhave Advantage on saving throws to (?:avoid|resist)\b/i).test(this.traitText)) return [];
    return DDBDescriptions.saveAdvantageConditions(this.traitText).statuses;
  }

  get isAura(): boolean {
    return this.isAdvantageAura || this.isConditionImmunityAura || this.conditionSaveStatuses.length > 0;
  }

  /** Only the monster's undead allies benefit ("Undead creatures of Lord Soth's choice"). */
  get undeadOnly(): boolean {
    return (/undead creatures of/i).test(this.traitText);
  }

  get radius(): string {
    const match = this.traitText.match(/(\d+)-foot Emanation|within (\d+) feet/i);
    return match?.[1] ?? match?.[2] ?? "10";
  }

  override get type(): IDDBActivityType | null {
    if (!this.isAura) return null;
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    if (!this.isAura) return {};
    const types = this.undeadOnly ? ["undead" as TCreatureTypes] : [];
    return {
      name: "Aura",
      activationType: "special",
      targetType: "ally",
      data: {
        target: {
          override: true,
          affects: {
            type: "ally",
          },
          template: {
            count: "1",
            contiguous: false,
            type: "radius",
            size: this.radius,
            units: "ft",
          },
        },
        behaviors: [
          this.isAdvantageAura || this.conditionSaveStatuses.length > 0
            ? DDBEnricherData.BehaviorHelper.applyEffect({
              effects: this.data.name,
              types,
            })
            : DDBEnricherData.BehaviorHelper.applyEffect({
              effects: [SRDEffects.conditionImmunity("charmed"), SRDEffects.conditionImmunity("frightened")],
              types,
            }),
        ],
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const statuses = this.conditionSaveStatuses;
    const endsToo = (/\bsaving throws to (?:avoid|resist) or end\b/i).test(this.traitText);
    const labels = statuses.map((status) => status.charAt(0).toUpperCase() + status.slice(1));
    if (!this.isAdvantageAura && statuses.length > 0) {
      return [
        {
          name: this.data.name,
          standalone: true,
          options: {
            description: `Advantage on saving throws to avoid${endsToo ? " or end" : ""}: ${labels.join(", ")}, while inside the ${this.data.name} emanation; it does not apply while the source is Incapacitated.`,
          },
          ac5eChanges: [
            DDBEnricherData.ChangeHelper.ac5eChange(
              statuses.map((status) => `riderStatuses.${status}`).join(" || "),
              20,
              "flags.automated-conditions-5e.save.advantage",
            ),
            ...(endsToo
              ? [DDBEnricherData.ChangeHelper.ac5eChange(
                `optin; name=${this.data.name}; description=A saving throw to end the ${labels.join(" or ")} condition; ${statuses.map((status) => `(rollingActor.statuses.${status} && !riderStatuses.${status})`).join(" || ")}`,
                20,
                "flags.automated-conditions-5e.save.advantage",
              )]
              : []),
          ],
        },
      ];
    }
    if (!this.isAdvantageAura) return [];
    return [
      {
        name: this.data.name,
        standalone: true,
        changes: [
          DDBEnricherData.ChangeHelper.ruleAdvantageChange("attack"),
          DDBEnricherData.ChangeHelper.ruleAdvantageChange("save"),
        ],
        options: {
          description: `Advantage on attack rolls and saving throws while inside the ${this.data.name} emanation; it does not apply while the source is Incapacitated.`,
        },
      },
    ];
  }

}
