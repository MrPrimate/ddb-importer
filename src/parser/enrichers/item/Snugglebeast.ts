import DDBEnricherData from "../data/DDBEnricherData";
import { itemHeal } from "./_ItemActivities";
import { touchRange } from "../data/ActivityShapes";

const KINDS: Record<string, number> = { Owlbear: 1, Unicorn: 2, Dragon: 3, Tarrasque: 4 };

/**
 * Snugglebeast (The Griffon's Saddlebag: Book One): a creature that spends Hit Dice at the end of a Short
 * Rest spent snuggling the toy regains extra Hit Points, 1d6 to 4d6 by kind (owlbear, unicorn, dragon,
 * tarrasque). One Snugglebeast at a time, and each creature once per Long Rest from the same toy (by
 * hand). The kind records carry their own heal; the generic record one per kind.
 */
export default class Snugglebeast extends DDBEnricherData {

  get recordName(): string {
    return this.ddbName;
  }

  get kinds(): string[] {
    const kind = (/\((\w+)\)/).exec(this.recordName)?.[1];
    return kind && KINDS[kind] ? [kind] : Object.keys(KINDS);
  }

  static heal(kind: string, single: boolean): IDDBAdditionalActivity {
    return itemHeal(single ? "Snuggle" : `Snuggle: ${kind}`, DDBEnricherData.basicDamagePart({
      number: KINDS[kind],
      denomination: 6,
      types: ["healing"],
    }), {
      activationType: "shortRest",
      condition: "At the end of a Short Rest spent snuggling the toy, a creature that regains Hit Points by spending Hit Dice regains these too. Once per Long Rest for each creature, and only one Snugglebeast at a time",
      selfTarget: false,
      template: "creature",
      range: touchRange(),
    });
  }

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const kinds = this.kinds;
    return kinds.map((kind) => Snugglebeast.heal(kind, kinds.length === 1));
  }

}
