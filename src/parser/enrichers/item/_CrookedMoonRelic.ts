import DDBEnricherData from "../data/DDBEnricherData";

/**
 * The relics of The Crooked Moon Part One: one record per rarity, named "<Relic>, +1" (Rare),
 * "<Relic>, +2" (Very Rare) and "<Relic>, +3" (Legendary), and an unsuffixed "Varies" root that DDB
 * does not let into an inventory. Each tier adds properties, and a property's save DC is 16 + the
 * relic's bonus. The tier is read from DDB's own record name, so a nickname on a character's copy
 * does not change it; the root builds at the Rare tier with a hidden note, as the Blunderbuss of the
 * Grinning Sinner and the Bell of the Dusk Mother do.
 */
export function relicRecordName(enricher: DDBEnricherData): string {
  return String(foundry.utils.getProperty(enricher.ddbParser, "ddbName") ?? enricher.ddbParser?.originalName ?? enricher.name);
}

/** The relic's bonus: 1 Rare, 2 Very Rare, 3 Legendary; the root reads as Rare. */
export function relicBonus(enricher: DDBEnricherData): number {
  const match = (/, \+([123])\s*$/).exec(relicRecordName(enricher));
  return match ? Number(match[1]) : 1;
}

/** Whether this is the unsuffixed "Varies" root record. */
export function isRelicRoot(enricher: DDBEnricherData): boolean {
  return !(/, \+[123]\s*$/).test(relicRecordName(enricher));
}

/** A hidden note on the root record saying it is built at the Rare tier. */
export function relicRootNote(enricher: DDBEnricherData, id: string): string | undefined {
  if (!isRelicRoot(enricher)) return undefined;
  return `
<section class="secret ddbSecret" id="secret-${id}">
<p><strong>Implementation Details</strong></p>
<p>This is the "Varies" record, so it is built at the Rare tier (+1, save DCs 17) without the modifiers DDB gives each rarity's record. Import the Rare, Very Rare or Legendary record instead.</p>
</section>`;
}

/**
 * Base for the relic enrichers that need nothing else as a base: the tier getters, the shared
 * save DC and the root's note. A relic that summons extends `SRDSummonItem` and calls the
 * functions above instead.
 */
export default abstract class CrookedMoonRelic extends DDBEnricherData {

  /** used for the root note's element id */
  abstract get relicKey(): string;

  get bonus(): number {
    return relicBonus(this);
  }

  get veryRare(): boolean {
    return this.bonus >= 2;
  }

  get legendary(): boolean {
    return this.bonus >= 3;
  }

  get isRoot(): boolean {
    return isRelicRoot(this);
  }

  /** "save DC = 16 + the relic's bonus" */
  get dc(): number {
    return 16 + this.bonus;
  }

  /** The root note, for an enricher's `override`. */
  get rootOverride(): IDDBOverrideData {
    const descriptionSuffix = relicRootNote(this, this.relicKey);
    return descriptionSuffix ? { descriptionSuffix } : {};
  }

}
