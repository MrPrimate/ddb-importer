import DDBEnricherData from "../data/DDBEnricherData";
import {
  itemActivity,
  itemCast,
  itemCastSpellName,
  itemFeature,
  itemProperty,
  itemUses,
  setItemCastDetails,
  setItemCastUses,
  shippedItemSpellNames,
  weaponRange,
} from "./_ItemActivities";

/**
 * Wave (2014) "functions as a trident of fish command" and can be used "as a cube of force by
 * choosing the effect". dnd5e has one uses pool per item, so the item pool is the cube's 36 charges
 * (1d20 back at dawn), and each cube face is an action spending its charge cost from it: a 15-foot
 * cube barrier centred on and moving with you for 1 minute, placed as an emanation reaching 5 feet
 * past your space (the sixth face, ending the barrier, costs nothing). The trident's Dominate Beast
 * (DC 15, on a beast with an innate swimming speed) runs on the trident's own 3 charges (1d3 back at
 * dawn), kept as the cast's own uses. The text never names the spell, so the cast is built when DDB
 * ships none. The 2024 record prints its own charges and spells, which the parser reads; its level
 * 9 Globe of Invulnerability is once per dawn from its own use, which DDB's shipped spell carries
 * neither of. A 2024 natural 20 deals an extra 21 necrotic; a 2014 critical hit deals extra necrotic
 * equal to half the target's hit point maximum, entered by hand, and the 2014 trident gives a cap of
 * water breathing's bubble of air.
 */
export default class Wave extends DDBEnricherData {

  static DOMINATE = "Dominate Beast";

  static GLOBE = "Globe of Invulnerability";

  /** The cube of force faces Wave chooses between: name, charge cost and what the barrier stops. */
  static CUBE_FACES: [string, number, string][] = [
    ["Cube of Force: Block Gases", 1, "Gases, wind and fog can't pass through the barrier"],
    ["Cube of Force: Block Nonliving Matter", 2, "Nonliving matter can't pass through the barrier; walls, floors and ceilings can pass through at your discretion"],
    ["Cube of Force: Block Living Matter", 3, "Living matter can't pass through the barrier"],
    ["Cube of Force: Block Spells", 4, "Spell effects can't pass through the barrier"],
    ["Cube of Force: Block Everything", 5, "Nothing can pass through the barrier; walls, floors and ceilings can pass through at your discretion"],
  ];

  /**
   * One cube of force face: an action spending its charges for the barrier, a 15-foot cube centred
   * on you that moves with you, as an emanation 5 feet past your space. Choosing another face
   * changes the barrier and resets its duration.
   */
  static cubeFace(name: string, charges: number, condition: string): IDDBAdditionalActivity {
    return itemActivity(name, DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
      noConsumeTargets: false,
      addItemConsume: true,
      itemConsumeValue: `${charges}`,
      noTemplate: false,
      data: {
        duration: { value: "1", units: "minute", special: "", override: true },
      },
    }, {
      activationOverride: {
        type: "action",
        value: 1,
        condition: `${condition}. The barrier lasts until the duration ends, you end it, or the cube's charges run out; if your movement brings it against a solid object that can't pass, you can't move closer`,
      },
      rangeOverride: { override: true, value: null, units: "self", special: "" },
      targetOverride: {
        override: true,
        affects: { count: "", type: "", choice: false },
        template: { count: "1", contiguous: false, type: "radius", size: "5", width: "", height: "", units: "ft" },
      } as IDDBActivityBuild["targetOverride"],
    });
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const range = weaponRange(this);
    if (!this.is2014) {
      return [
        itemProperty("Natural 20: Necrotic", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
          damageParts: [DDBEnricherData.basicDamagePart({ customFormula: "21", types: ["necrotic"] })],
          condition: "When you roll a 20 on the d20 for an attack roll with this weapon",
          range,
          noeffect: true,
          data: { duration: { value: "", units: "inst", special: "", override: true } },
        }),
      ];
    }
    const dominate = shippedItemSpellNames(this).includes(Wave.DOMINATE)
      ? []
      : [itemCast(Wave.DOMINATE, { dc: 15 })];
    return [
      ...dominate,
      ...Wave.CUBE_FACES.map(([name, charges, condition]) => Wave.cubeFace(name, charges, condition)),
      itemFeature("Cube of Force: Deactivate", {
        activationType: "action",
        condition: "The barrier deactivates",
      }),
      // half the target's hit point maximum has no formula
      itemProperty("Critical Hit: Necrotic", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ customFormula: "0", types: ["necrotic"] })],
        condition: "When you score a critical hit with this weapon: extra necrotic damage equal to half the target's hit point maximum (enter it as the situational bonus)",
        range,
        noeffect: true,
        data: { duration: { value: "", units: "inst", special: "", override: true } },
      }),
      itemFeature("Water Breathing Bubble", {
        activationType: "action",
        condition: "While holding Wave underwater: a bubble of air around your head lets you breathe normally until you speak the command word again, stop holding Wave, or are no longer underwater",
        duration: { value: "", units: "spec", special: "Until dismissed, you stop holding Wave or leave the water" },
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    if (!this.is2014) return { retainActivityUseSpent: true };
    // the cast's own trident charges are not DDB's, so a spent one is kept across re-imports
    return {
      ...itemUses(this, "36", [{ period: "dawn", type: "formula", formula: "1d20" }]),
      retainActivityUseSpent: true,
    };
  }

  override async cleanup(): Promise<void> {
    if (!this.is2014) {
      setItemCastUses(this.data, { limited: [Wave.GLOBE], period: "dawn" });
      setItemCastDetails(this.data, { [Wave.GLOBE]: { level: 9 } });
      return;
    }
    // the trident's 3 charges, 1d3 back at dawn, as the cast's own uses: the item pool is the cube's
    for (const activity of Object.values((this.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {})) {
      if (activity.type !== "cast" || itemCastSpellName(activity) !== Wave.DOMINATE) continue;
      activity.uses = { spent: 0, max: "3", recovery: [{ period: "dawn", type: "formula", formula: "1d3" }] };
      foundry.utils.setProperty(activity, "consumption.targets", [
        { type: "activityUses", target: "", value: "1", scaling: { mode: "", formula: "" } },
      ]);
    }
    setItemCastDetails(this.data, {
      [Wave.DOMINATE]: {
        dc: 15,
        activation: { type: "action", value: 1, condition: "On a beast that has an innate swimming speed" },
      },
    });
  }

}
