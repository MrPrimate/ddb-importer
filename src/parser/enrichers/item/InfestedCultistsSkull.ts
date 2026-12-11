import DDBEnricherData from "../data/DDBEnricherData";
import {
  itemCantripAttack, itemText, itemUses, removeItemCasts, removeItemSpellListEntries, setItemCastCharges, setItemCastDetails,
} from "./_ItemActivities";
import { actionActivation } from "../data/ActivityShapes";

/**
 * Infested Cultist's Skull: 7 petals, 1d4 regrown at dawn, and the skull crumbles when the last is
 * plucked (equipment has no autoDestroy, so the casts' condition says so). Each petal casts guiding
 * bolt at +5 to hit dealing necrotic damage instead of radiant (the uncommon skull, and the record
 * carrying both), or blight at DC 16 (the very rare skull). A
 * cast cannot change the spell's damage type, so the guiding bolt is the skull's own ranged spell
 * attack with the spell's 1st-level dice and its glittering rider.
 */
export default class InfestedCultistsSkull extends DDBEnricherData {

  static GUIDING_BOLT = "Guiding Bolt";

  static LAST_PETAL = "Plucking the last petal destroys the skull";

  get #castsGuidingBolt(): boolean {
    return (/\bpluck a petal to cast the guiding bolt spell\b/i).test(itemText(this));
  }

  // the parse's own activity is the curse's 2d6 to whoever tears off a black petal, not the skull's
  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "7", [{ period: "dawn", type: "formula", formula: "1d4" }]);
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (!this.#castsGuidingBolt) return [];
    return [
      itemCantripAttack(InfestedCultistsSkull.GUIDING_BOLT, {
        dice: 4, denomination: 6, damageType: "necrotic", range: "120", bonus: 5, charges: 1,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.#castsGuidingBolt) return [];
    return [
      {
        name: "Glittering",
        activitiesMatch: [InfestedCultistsSkull.GUIDING_BOLT],
        statuses: ["Marked"],
        options: {
          transfer: false,
          expiry: "sourceEnd",
          description: "The next attack roll made against this creature before the end of the attacker's next turn has Advantage.",
        },
        daeSpecialDurations: ["isAttacked"],
        midiChanges: [
          DDBEnricherData.ChangeHelper.overrideChange("1", 20, "flags.midi-qol.grants.advantage.attack.all"),
        ],
      },
    ];
  }

  // the necrotic attack replaces the guiding bolt cast
  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, [{ spell: "Blight", charges: 1, dc: 16 }]);
    setItemCastDetails(this.data, { Blight: { activation: actionActivation(InfestedCultistsSkull.LAST_PETAL) } });
    const attack = Object.values((this.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {})
      .find((activity) => activity.type === "attack" && activity.name === InfestedCultistsSkull.GUIDING_BOLT);
    if (attack) foundry.utils.setProperty(attack, "activation.condition", InfestedCultistsSkull.LAST_PETAL);
    if (!this.#castsGuidingBolt) return;
    removeItemCasts(this.data, [InfestedCultistsSkull.GUIDING_BOLT]);
    removeItemSpellListEntries(this, [InfestedCultistsSkull.GUIDING_BOLT]);
  }

}
