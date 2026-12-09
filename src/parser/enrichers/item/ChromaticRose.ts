import DDBEnricherData from "../data/DDBEnricherData";
import { consumableStub, itemFeature, usedUpItemUses } from "./_ItemActivities";

const COLOR_TYPES: Record<string, string> = {
  Black: "acid",
  Blue: "lightning",
  Green: "poison",
  Red: "fire",
  White: "cold",
};

/**
 * Chromatic Rose (The Wild Beyond the Witchlight), the root and each color: resistance to the
 * color's damage type while held (DDB's modifier, rebuilt to end once the rose is used),
 * Disintegrate when more than 10 damage of that type would get through (you take none), and Blow
 * Petals, a 20-foot cone of 3d10 (DC 15 Constitution, half on a save). Either destroys the rose: a
 * consumable with one use. The root offers every color's type to pick.
 */
export default class ChromaticRose extends DDBEnricherData {

  override get documentStub(): IDDBDocumentStub {
    return consumableStub();
  }

  get damageTypes(): string[] {
    const color = Object.keys(COLOR_TYPES).find((key) => this.ddbName.startsWith(key));
    return color ? [COLOR_TYPES[color]] : Object.values(COLOR_TYPES);
  }

  get damageLabel(): string {
    const types = this.damageTypes;
    return types.length === 1 ? `${types[0]} damage` : "damage of the rose's type";
  }

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
      name: "Blow Petals",
      activationType: "action",
      activationCondition: "Blowing the petals destroys the rose",
      addItemConsume: true,
      data: {
        range: { value: null, units: "self", special: "", override: true },
        target: {
          override: true,
          affects: { count: "", type: "creature", choice: false, special: "" },
          template: { count: "", contiguous: false, type: "cone", size: "20", width: "", height: "", units: "ft" },
        },
        duration: { value: "", units: "inst", special: "", override: true },
        save: { ability: ["con"], dc: { calculation: "", formula: "15" } },
        damage: {
          onSave: "half",
          parts: [DDBEnricherData.basicDamagePart({ number: 3, denomination: 10, types: this.damageTypes })],
        },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Disintegrate", {
        condition: `When you would take more than 10 ${this.damageLabel} from one source after resistance: the rose disintegrates and you take no damage`,
        charges: "1",
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return usedUpItemUses(this, "1");
  }

  // DDB's resistance is rebuilt below, ending once the rose's use is spent
  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    const types = this.damageTypes;
    if (types.length !== 1) return [];
    const helper = DDBEnricherData.ChangeHelper;
    const resistance = helper.damageResistanceChange(types[0]);
    // dnd5e gives an effect's conditions its host item as `item`: a spent rose is destroyed
    resistance.conditions = helper.conditions({ k: "item.uses.spent", o: "exact", v: 0 });
    return [
      {
        name: this.data.name,
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: `Resistance to ${types[0]} damage while you hold the rose, until it is used.`,
        },
        changes: [resistance],
      },
    ];
  }

}
