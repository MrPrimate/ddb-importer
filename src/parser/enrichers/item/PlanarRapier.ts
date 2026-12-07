import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { weaponStrike } from "./_ItemActivities";

/**
 * Planar Rapier (The Griffon's Saddlebag: Book One): a +2 rapier with 5 charges, 1d4 + 1 back at
 * dawn (DDB's). A charge on a melee attack extends its reach by 5 feet (Extended Strike), or after an
 * attack against a target within 5 feet it pierces through to a second target 5 feet behind (Pierce
 * Through, a second attack). Either way the target takes an extra 2d8 Force damage on a hit. These
 * replace DDB's Restriction attack.
 */
export default class PlanarRapier extends WeaponProperties {

  static EXTEND = "Extended Strike";

  static PIERCE = "Pierce Through";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    const force = [DDBEnricherData.basicDamagePart({ number: 2, denomination: 8, type: "force" })];
    const extend = weaponStrike(PlanarRapier.EXTEND, {
      parts: force,
      condition: "Expend a charge as you make a melee attack roll with the rapier: its reach increases by 5 feet for the attack",
      requireMagic: true,
      charges: 1,
    });
    foundry.utils.setProperty(extend, "overrides.data.range", { value: "10", units: "ft", special: "", override: true });
    const pierce = weaponStrike(PlanarRapier.PIERCE, {
      parts: force,
      condition: "Expend a charge immediately after a melee attack roll with the rapier against a target within 5 feet: attack a second target 5 feet behind it and within 10 feet of you, as part of the same attack. The first target gives it no Cover",
      requireMagic: true,
      charges: 1,
    });
    // part of the same attack, so no further action
    foundry.utils.setProperty(pierce, "build.activationOverride.type", "special");
    foundry.utils.setProperty(pierce, "build.activationOverride.value", null);
    foundry.utils.setProperty(pierce, "overrides.data.range", { value: "10", units: "ft", special: "", override: true });
    return [extend, pierce];
  }

}
