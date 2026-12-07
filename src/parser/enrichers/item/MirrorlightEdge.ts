import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemFeature, itemUses, offMidiHitPath, weaponStrike } from "./_ItemActivities";

/**
 * Mirrorlight Edge (The Griffon's Saddlebag: Book One): a Magic action emits up to two ghostly
 * projections of the sword (Emit Projections, refilling the item's uses, which count them). Missing
 * with a projection, you can dismiss one to reroll the d20 (Ghostly Reroll). Hits add 1d4 Slashing per
 * projection (Razor Projections). It starts with none. Its Dim Light, 10 feet per projection, is two
 * disabled toggles.
 */
export default class MirrorlightEdge extends WeaponProperties {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    return [
      weaponStrike("Razor Projections", {
        parts: [DDBEnricherData.basicDamagePart({ customFormula: "(@item.uses.value)d4", types: ["slashing"] })],
        condition: "You hit while the sword has at least one projection: an extra 1d4 Slashing damage for each projection (the item's remaining uses)",
        requireMagic: true,
      }),
      offMidiHitPath(itemFeature("Emit Projections", {
        activationType: "action",
        condition: "Speak the command word: the sword emits up to two ghostly projections, lasting until you dismiss them (no action required). Sheathing it hides them and their light without dismissing them",
        charges: "-2",
      })),
      offMidiHitPath(itemFeature("Ghostly Reroll", {
        condition: "You miss with an attack roll using the sword while it has a projection: dismiss one to reroll the d20, and use the new roll",
        charges: "1",
      })),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (this.stopDefaultActivity) return [];
    const helper = DDBEnricherData.ChangeHelper;
    const light = (count: string, radius: number) => ({
      name: `Mirrorlight Edge: ${count}`,
      tokenChanges: [helper.upgradeChange(radius, 20, "token.light.dim")],
      options: {
        transfer: true,
        disabled: true,
        durationSeconds: null,
        expiry: null,
        description: `The drawn sword sheds Dim Light in a ${radius}-foot radius. Enable this effect for its current projections, and disable it when it has none or is sheathed.`,
      },
    });
    return [light("One Projection", 10), light("Two Projections", 20)];
  }

  // a new sword has no projections until the command word; a re-import keeps the spent count
  override get override(): IDDBOverrideData {
    if (this.stopDefaultActivity) return {};
    const uses = itemUses(this, "2");
    return { ...uses, uses: { ...uses.uses!, spent: 2 } };
  }

}
