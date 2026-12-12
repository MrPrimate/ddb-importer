import DDBEnricherData from "../../data/DDBEnricherData";
import { regionPlacerData } from "../../data/RegionBuilders";
import { DAMAGE_TYPES } from "../Generic/_ResistanceText";
import { durationPatch } from "../../data/ActivityShapes";

/**
 * A square of unholy ground the mage places within range for up to a minute of concentration:
 * enemies standing in it are vulnerable to a damage type. The square is a stationary region whose
 * native applyActiveEffect behavior gives enemies inside it the vulnerability and takes it away
 * when they leave.
 */
export default class UnhallowedGround extends DDBEnricherData {

  get #text(): string {
    const parser = this.ddbParser as { strippedHtml?: string } | undefined;
    return (parser?.strippedHtml ?? "").replace(/[’‘]/g, "'").replace(/\s+/g, " ");
  }

  get #ground(): { size: string; range: string; minutes: string; type: string } | null {
    const text = this.#text;
    const size = text.match(/\b(\d+)-foot[- ]square\b/i)?.[1];
    const type = text.match(new RegExp(`\\b(?:enemy|enemies|hostile creatures?)\\b[^.]*\\bvulnerab\\w* to (${DAMAGE_TYPES.join("|")}) damage`, "i"))?.[1];
    if (!size || !type) return null;
    return {
      size,
      type: type.toLowerCase(),
      range: text.match(/\bwithin (\d+) feet of (?:it|him|her|them|itself|themselves)\b/i)?.[1] ?? "60",
      minutes: text.match(/\bfor up to (\d+) minutes?\b/i)?.[1] ?? "1",
    };
  }

  get effectName(): string {
    return (this.name ?? "").split("(")[0].trim();
  }

  override get type(): IDDBActivityType | null {
    return this.#ground ? DDBEnricherData.ACTIVITY_TYPES.UTILITY : null;
  }

  override get activity(): IDDBActivityData | null {
    const ground = this.#ground;
    if (!ground) return null;
    return regionPlacerData("Place Unhallowed Ground", {
      template: { type: "square", size: ground.size, stationary: true },
      affects: "enemy",
      range: ground.range,
      activationType: "action",
      duration: durationPatch({ units: "minute", value: ground.minutes, concentration: true }),
      behaviors: [
        DDBEnricherData.BehaviorHelper.applyEffect({ effects: this.effectName }),
      ],
    });
  }

  override get effects(): IDDBEffectHint[] {
    const ground = this.#ground;
    if (!ground) return [];
    return [
      {
        name: this.effectName,
        standalone: true,
        changes: [DDBEnricherData.ChangeHelper.damageVulnerabilityChange(ground.type)],
        options: {
          expiry: null,
          durationSeconds: null,
          description: `Vulnerability to ${ground.type} damage while standing in the unhallowed ground.`,
        },
      },
    ];
  }

}
