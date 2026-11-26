import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Heliana's Guide 2nd-level spell: a failed Charisma save soulbinds the creature for 24 hours, so a
 * creature that dies keeps its magic for harvesting. Grim Hollow's cantrip of the same name (food
 * kept from decay) is left as DDB builds it.
 */
export default class Preserve extends DDBEnricherData {

  get isHeliana(): boolean {
    const sources = (this.ddbParser?.ddbDefinition as IDDBSpellDefinition | undefined)?.sources ?? [];
    return sources.some((source) => source.sourceId === 162);
  }

  override get clearAutoEffects(): boolean {
    return this.isHeliana;
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.isHeliana) return [];
    return [
      {
        name: "Preserve: Soulbound",
        options: {
          description: "Your magical essence is tied to your form. If you die while soulbound, your magic stays bound to your components for 24 hours, so harvesting can start any time in that period; once it starts, the spell ends for your corpse.",
        },
      },
    ];
  }

}
