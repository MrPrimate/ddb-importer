import DDBEnricherData from "../data/DDBEnricherData";
import { artifactStage, setItemCastDetails, setItemCastUses } from "./_ItemActivities";
import { actionActivation, activityRange, limitedUses, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Hide of the Feral Guardian, a Vestige of Divergence (Explorer's Guide to Wildemount; Dormant,
 * Awakened, Exalted, the unsuffixed record carrying the exalted text). +1 AC (+2 awakened, +3
 * exalted; DDB's), and while transformed into another creature's statistics a matching bonus to
 * melee attack and damage rolls, keeping the armor's benefits (a disabled effect to enable while
 * transformed). An action casts polymorph on yourself once per dawn from its own use (the cast is
 * DDB's item spell or the one read from the description, and the item's uses are cleared), keeping
 * your Intelligence, Wisdom and Charisma: a giant owl, a cave bear (polar bear statistics) once
 * awakened, a guardian wolf once exalted.
 */
export default class HideOfTheFeralGuardian extends DDBEnricherData {

  static SPELL = "Polymorph";

  get stage(): number {
    return artifactStage(this.ddbName);
  }

  get forms(): string {
    return ["a giant owl", "a giant owl or a cave bear (polar bear statistics)", "a giant owl, a cave bear (polar bear statistics) or a guardian wolf"][this.stage];
  }

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override async cleanup(): Promise<void> {
    const data = this.data as { system?: { activities?: Record<string, I5eActivity> } };
    setItemCastDetails(data, {
      [HideOfTheFeralGuardian.SPELL]: {
        activation: actionActivation(`On yourself only, transforming into ${this.forms} while retaining your Intelligence, Wisdom, and Charisma scores`),
        range: activityRange({ units: "self", value: "" }),
        target: targetPatch({
          type: "self",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" }),
          prompt: false,
        }),
      },
    });
    setItemCastUses(data, { limited: [HideOfTheFeralGuardian.SPELL], period: "dawn" });
  }

  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true, uses: limitedUses({ max: "" }) };
  }

  override get effects(): IDDBEffectHint[] {
    const bonus = `${this.stage + 1}`;
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Hide of the Feral Guardian: Transformed",
        changes: [
          helper.unsignedAddChange(bonus, 20, "system.rolls.attack.mwak.bonus"),
          helper.unsignedAddChange(bonus, 20, "system.rolls.damage.mwak.bonus"),
        ],
        options: {
          transfer: true,
          disabled: true,
          description: `While you are transformed by an effect that replaces any of your game statistics with those of another creature, you have a +${bonus} bonus to melee attack and damage rolls, and you retain the benefits of this armor. Enable this effect while transformed.`,
        },
      },
    ];
  }

}
