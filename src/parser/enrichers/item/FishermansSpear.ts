import DDBEnricherData from "../data/DDBEnricherData";
import { weaponStrike } from "./_ItemActivities";
import { attackPatch } from "../data/ActivityShapes";

/**
 * Fisherman's Spear (Obojima: Tales from the Tall Grass): a melee attack with it can extend the
 * haft to reach a creature up to 15 feet away, with a -1 penalty to the attack roll for every 5
 * feet beyond its normal reach. The weapon attack stands; Extend (10 ft) and Extend (15 ft) are the
 * same attack at that reach and penalty. dnd5e has no activity reach and takes attack modes from the
 * weapon, so the activity range only labels the distance, the thrown modes stay on offer (the
 * condition says melee only), and AC5e's melee range check gets the reach from an effect.
 */
export default class FishermansSpear extends DDBEnricherData {

  static EXTENDS = [{ reach: 10, penalty: -1 }, { reach: 15, penalty: -2 }];

  static extendName(reach: number): string {
    return `Extend (${reach} ft)`;
  }

  static extend(reach: number, penalty: number): IDDBAdditionalActivity {
    const strike = weaponStrike(FishermansSpear.extendName(reach), {
      parts: [],
      condition: `A melee attack (not thrown): the haft extends to a creature up to ${reach} feet away`,
    });
    foundry.utils.mergeObject(strike.overrides!.data as object, {
      attack: attackPatch({ bonus: `${penalty}`, type: "melee", classification: "weapon" }),
      range: { value: `${reach}`, units: "ft", special: "", override: true },
    });
    return strike;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return FishermansSpear.EXTENDS.map(({ reach, penalty }) => FishermansSpear.extend(reach, penalty));
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Fisherman's Spear: Extended Reach",
        ac5eOnly: true,
        options: {
          transfer: true,
          description: "The Extend attacks reach a creature up to 10 or 15 feet away.",
        },
        // only AC5e's melee out-of-range check reads a reach (dnd5e has none)
        ac5eChanges: FishermansSpear.EXTENDS.map(({ reach }) =>
          DDBEnricherData.ChangeHelper.ac5eChange(
            `reach=${reach}; activity.name === '${FishermansSpear.extendName(reach)}'`,
            20,
            "flags.automated-conditions-5e.range",
          ),
        ),
      },
    ];
  }

}
