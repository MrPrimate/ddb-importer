import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import { itemUses, setItemCastCharges, setItemCastDetails } from "./_ItemActivities";

/**
 * Love's Embrace (the record, the greatsword and each scimitar): the weapon casts fire shield twice,
 * regaining both uses at dawn, and an attuned creature can't cast it this way more than once a day,
 * which is left to the cast's condition (the uses are the weapon's, shared by its two wielders). The
 * greatsword and its two scimitars import as separate items, each with the two uses, so the
 * condition says the uses are shared between the forms.
 * The elemental dice DDB files as restricted modifiers (which became "Restriction:" attacks) are the
 * weapon attack's own: the greatsword deals an extra 1d6 Cold and 1d6 Fire, each scimitar 1d6 of its
 * element. The scimitars are thrown (20/60) and deal Piercing damage when thrown, offered as a second
 * base damage type. The record without a form describes the command word that separates or
 * recombines the weapon, a Bonus Action.
 */
export default class LovesEmbrace extends DDBEnricherData {

  get recordName(): string {
    return (this.ddbParser?.originalName ?? this.name).replace(/[\u2018\u2019]/g, "'");
  }

  get isScimitar(): boolean {
    return this.recordName.includes("Scimitar");
  }

  /** The extra elemental damage of this form: both elements on the greatsword, one per scimitar. */
  get elements(): string[] {
    if (this.recordName.includes("Greatsword")) return ["cold", "fire"];
    if (this.recordName.includes("(Cold)")) return ["cold"];
    if (this.recordName.includes("(Fire)")) return ["fire"];
    return [];
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get activity(): IDDBActivityData {
    if (this.elements.length === 0) {
      return {
        name: "Separate or Recombine",
        activationType: "bonus",
        activationCondition: "Speak the command word to separate the greatsword into two scimitars or recombine them; if you hold neither, summon the greatsword or one or both scimitars to your free hand from the same plane",
        noConsumeTargets: true,
      };
    }
    return {
      primaryOnly: true,
      damageParts: this.elements.map((type) => DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, type })),
    };
  }

  override get override(): IDDBOverrideData {
    return {
      ...itemUses(this, "2", [{ period: "dawn", type: "recoverAll" }]),
      func: ({ enricher }) => {
        if (!this.isScimitar) return;
        const system = enricher.data.system as {
          properties?: string[];
          range?: Record<string, unknown>;
          damage?: { base?: { types?: string[] } };
        };
        system.properties = utils.addToProperties(system.properties ?? [], "thr");
        system.range = { ...(system.range ?? {}), value: 20, long: 60, units: "ft" };
        const base = system.damage?.base;
        if (base) base.types = [...new Set([...(base.types ?? []), "piercing"])];
      },
    };
  }

  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, [{ spell: "Fire Shield", charges: 1 }]);
    setItemCastDetails(this.data, {
      "Fire Shield": {
        activation: {
          type: "action",
          value: 1,
          condition: "The greatsword and both scimitars share the two uses; an attuned creature can't cast it this way more than once each day",
        },
      },
    });
  }

}
