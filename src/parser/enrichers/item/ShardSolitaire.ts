import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast, itemProperty, setItemCastCharges, setItemCastDetails, shippedItemSpellNames } from "./_ItemActivities";

interface IShardSpell {
  spell: string;
  charges: number;
  note?: string;
}

/**
 * Shard Solitaire (Keys from the Golden Vault), the family root and its five gemstones (the "Shard
 * Solitaire" hint): Rift Step (a bonus action teleport within 30 feet, or up to 60 feet with a DC 16
 * Constitution save against 3d10 force after it; the parse made it a save spending a charge), and
 * the stone's spells for its charges as an action at DC 16 with no material components: banishment
 * and mirror image on every stone, two more by gemstone (the root lists only the common two).
 */
export default class ShardSolitaire extends DDBEnricherData {

  // the description's table lists every stone's spells; each stone casts only its own
  override get noDescriptionSpells(): boolean {
    return true;
  }

  static COMMON: IShardSpell[] = [
    { spell: "Banishment", charges: 3, note: "The target is banished to the stone's extradimensional space for the spell's duration" },
    { spell: "Mirror Image", charges: 1 },
  ];

  static STONES: Record<string, IShardSpell[]> = {
    "Black Sapphire": [{ spell: "Blight", charges: 3 }, { spell: "Finger of Death", charges: 6 }],
    "Diamond": [{ spell: "Ice Storm", charges: 3 }, { spell: "Simulacrum", charges: 6, note: "The duplicate has the same number of hit points as the creature it imitates (the spell's summon halves them: set them by hand)" }],
    "Jacinth": [{ spell: "Fireball", charges: 2 }, { spell: "Fire Storm", charges: 6 }],
    "Rainbow Pearl": [{ spell: "Prismatic Spray", charges: 6 }, { spell: "Water Breathing", charges: 2 }],
    "Ruby": [{ spell: "Fly", charges: 2 }, { spell: "Teleport", charges: 6 }],
  };

  /** This stone's spells, read from DDB's own name (a character's renamed item keeps it in ddbName). */
  get spells(): IShardSpell[] {
    const parser = this.ddbParser as { ddbName?: string; originalName?: string } | undefined;
    const name = parser?.ddbName ?? parser?.originalName ?? this.name;
    const stone = Object.keys(ShardSolitaire.STONES).find((key) => name.includes(`(${key})`));
    return [...ShardSolitaire.COMMON, ...(stone ? ShardSolitaire.STONES[stone] : [])];
  }

  /** Every stone's spells: spell names are unique across stones, so a shipped cast is fixed up whatever the name says. */
  static get ALL_SPELLS(): IShardSpell[] {
    return [...ShardSolitaire.COMMON, ...Object.values(ShardSolitaire.STONES).flat()];
  }

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.TELEPORT;
  }

  override get activity(): IDDBActivityData {
    return {
      type: DDBEnricherData.ACTIVITY_TYPES.TELEPORT,
      name: "Rift Step",
      activationType: "bonus",
      activationCondition: "While wearing or holding the stone: to an unoccupied space you can see within 30 feet, or up to 60 feet and then make the Unstable Rift save",
      noConsumeTargets: true,
      removeDamageParts: true,
      targetType: "self",
      noTemplate: true,
      data: {
        range: { value: "60", units: "ft", special: "", override: true },
        duration: { value: "", units: "inst", special: "", override: true },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const shipped = shippedItemSpellNames(this);
    return [
      itemProperty("Unstable Rift", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["con"], formula: "16" },
        damageParts: [DDBEnricherData.basicDamagePart({ number: 3, denomination: 10, type: "force" })],
        onSave: "none",
        selfTarget: true,
        condition: "Immediately after a Rift Step of more than 30 feet",
        noeffect: true,
        data: { duration: { value: "", units: "inst", special: "", override: true } as I5eActivity["duration"] },
      }),
      ...this.spells
        .filter(({ spell }) => !shipped.includes(spell))
        .map(({ spell, charges }) => itemCast(spell, { charges, dc: 16 })),
    ];
  }

  /** The casts, built or shipped: the stone's charges, an action, DC 16. */
  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, ShardSolitaire.ALL_SPELLS.map(({ spell, charges }) => ({ spell, charges, dc: 16 })));
    setItemCastDetails(this.data, Object.fromEntries(ShardSolitaire.ALL_SPELLS.map(({ spell, note }) => [spell, {
      dc: 16,
      activation: { type: "action", value: 1, condition: note ?? "" },
    }])));
  }

}
